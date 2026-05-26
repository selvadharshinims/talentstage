import 'server-only';

import { createHash } from 'crypto';
import type { z } from 'zod';

import { createSupabaseAdminClient } from '@/lib/supabase/admin';

/**
 * Groq Chat Completions wrapper.
 * Groq is OpenAI-API compatible, so we hit /openai/v1/chat/completions directly
 * with fetch — no SDK needed.
 *
 * Models tier names are stable so prompt files don't care which provider/model
 * is wired up. To swap providers (OpenAI, Together, Anyscale, OpenRouter…), just
 * change GROQ_BASE_URL and the env var names — everything else stays.
 */

const GROQ_BASE_URL = process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1';
const FAST_MODEL = process.env.GROQ_MODEL_FAST || 'llama-3.1-8b-instant';
const QUALITY_MODEL = process.env.GROQ_MODEL_QUALITY || 'llama-3.3-70b-versatile';

export type ModelTier = 'fast' | 'quality';

export interface RunModelArgs<T> {
  /** 'fast' for high-volume scoring, 'quality' for deeper reasoning */
  model: ModelTier;
  system?: string;
  prompt: string;
  schema: z.ZodType<T>;
  /** Stable identifier used to cache responses keyed by hash of inputs. */
  cacheKey?: string;
  maxTokens?: number;
  timeoutMs?: number;
  /** Returned if the model call fails or output fails schema parse. */
  fallback: T;
}

export interface RunModelResult<T> {
  data: T;
  cached: boolean;
  fallback: boolean;
}

function hashPrompt(model: string, system: string | undefined, prompt: string): string {
  return createHash('sha256').update(`${model}|${system ?? ''}|${prompt}`).digest('hex').slice(0, 32);
}

export async function runClaude<T>(args: RunModelArgs<T>): Promise<RunModelResult<T>> {
  const modelName = args.model === 'quality' ? QUALITY_MODEL : FAST_MODEL;
  const cacheKey = args.cacheKey ?? hashPrompt(modelName, args.system, args.prompt);
  const admin = createSupabaseAdminClient();

  // Cache lookup (non-fatal on error)
  try {
    const { data: cached } = await admin
      .from('ai_cache')
      .select('response')
      .eq('cache_key', cacheKey)
      .maybeSingle();
    if (cached?.response) {
      const parsed = args.schema.safeParse(cached.response);
      if (parsed.success) return { data: parsed.data, cached: true, fallback: false };
    }
  } catch {
    // cache miss / non-critical — continue
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    console.warn('[ai] GROQ_API_KEY missing — returning fallback');
    return { data: args.fallback, cached: false, fallback: true };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), args.timeoutMs ?? 20_000);

  try {
    const res = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: modelName,
        max_tokens: args.maxTokens ?? 1024,
        temperature: 0.4,
        response_format: { type: 'json_object' },
        messages: [
          ...(args.system ? [{ role: 'system', content: args.system }] : []),
          {
            role: 'user',
            content: `${args.prompt}\n\nRespond with valid JSON only. No prose, no markdown fences.`,
          },
        ],
      }),
    });
    clearTimeout(timer);

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.warn(`[ai] Groq HTTP ${res.status}: ${errText.slice(0, 200)}`);
      return { data: args.fallback, cached: false, fallback: true };
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = json.choices?.[0]?.message?.content?.trim() ?? '';
    const parsedJson = extractJson(text);
    const validated = args.schema.safeParse(parsedJson);
    if (!validated.success) {
      console.warn('[ai] schema parse failed', validated.error.flatten());
      return { data: args.fallback, cached: false, fallback: true };
    }

    // Best-effort cache write — don't await, don't fail the request on errors.
    admin
      .from('ai_cache')
      .upsert({
        cache_key: cacheKey,
        response: validated.data as unknown as object,
        model: modelName,
      })
      .then(() => undefined, () => undefined);

    return { data: validated.data, cached: false, fallback: false };
  } catch (err) {
    clearTimeout(timer);
    console.error('[ai] call failed', err);
    return { data: args.fallback, cached: false, fallback: true };
  }
}

function extractJson(text: string): unknown {
  const cleaned = text
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    // If the model returned prose around JSON, try to extract the first
    // { ... } or [ ... ] block.
    const match = cleaned.match(/[\[{][\s\S]*[\]}]/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
        return null;
      }
    }
    return null;
  }
}
