import 'server-only';

import { runClaude } from '@/lib/ai/client';
import {
  scopingAssistantResultSchema,
  budgetSuggestionResultSchema,
  type ScopingAssistantResult,
  type BudgetSuggestionResult,
} from '@/lib/validations/projects';

const SYSTEM_SCOPE = `You are a project scoping assistant for non-technical clients. You turn a vague request into a clear, actionable brief. Be specific about deliverables and realistic about timeline/budget for the Indian freelance market.`;

const FALLBACK_SCOPE: ScopingAssistantResult = {
  title: 'New project',
  description: 'Please refine the project description.',
  deliverables: [],
  suggested_timeline_days: 14,
  budget_range_min: 5000,
  budget_range_max: 25000,
  required_skills: [],
};

export async function scopeProject(rawIdea: string): Promise<{
  result: ScopingAssistantResult;
  fallback: boolean;
}> {
  const prompt = `A client described what they need in their own words. Turn this into a structured project brief.

Client's words: "${rawIdea}"

Return JSON:
{
  "title": "concise project title, max 80 chars",
  "description": "1-2 paragraph brief written for a freelancer to read",
  "deliverables": ["bullet list of concrete deliverables"],
  "suggested_timeline_days": realistic int,
  "budget_range_min": int in INR,
  "budget_range_max": int in INR,
  "required_skills": ["skills the freelancer must have"]
}

Be pragmatic — Indian freelance rates, not Silicon Valley rates.`;

  const { data, fallback } = await runClaude({
    model: 'quality',
    system: SYSTEM_SCOPE,
    prompt,
    schema: scopingAssistantResultSchema,
    fallback: FALLBACK_SCOPE,
    maxTokens: 1500,
    timeoutMs: 25_000,
  });

  return { result: data, fallback };
}

const SYSTEM_BUDGET = `You estimate freelance project budgets for the Indian market. Use the project description, skills, and any provided comparable projects to anchor your estimate. Always return a min/max range, never a single number.`;

const FALLBACK_BUDGET: BudgetSuggestionResult = {
  budget_range_min: 5000,
  budget_range_max: 25000,
  reasoning: 'AI estimator temporarily unavailable. Default range shown.',
};

export async function suggestBudget(args: {
  title: string;
  description: string;
  required_skills: string[];
  type: 'fixed' | 'hourly';
  comparables?: Array<{ title: string; budget_min: number; budget_max: number }>;
}): Promise<{ result: BudgetSuggestionResult; fallback: boolean }> {
  const compsBlock = (args.comparables ?? [])
    .map((c, i) => `${i + 1}. "${c.title}" — ₹${c.budget_min}–${c.budget_max}`)
    .join('\n');

  const prompt = `Project:
Title: ${args.title}
Type: ${args.type}
Required skills: ${args.required_skills.join(', ')}
Description: ${args.description.slice(0, 1500)}

${compsBlock ? `Comparable past projects:\n${compsBlock}\n` : ''}

Return JSON:
{
  "budget_range_min": int INR,
  "budget_range_max": int INR,
  "reasoning": "1-2 sentence justification"
}`;

  const { data, fallback } = await runClaude({
    model: 'fast',
    system: SYSTEM_BUDGET,
    prompt,
    schema: budgetSuggestionResultSchema,
    fallback: FALLBACK_BUDGET,
    maxTokens: 400,
    timeoutMs: 12_000,
  });

  return { result: data, fallback };
}
