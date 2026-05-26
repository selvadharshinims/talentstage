import 'server-only';

import { z } from 'zod';
import { runClaude } from '@/lib/ai/client';

export interface MatchCandidate {
  user_id: string;
  name: string | null;
  skills: string[];
  bio: string | null;
  hourly_rate: number | null;
  rating_avg: number | null;
  completed_contracts: number;
  badges: string[];
  portfolio_count: number;
}

export interface MatchProjectInput {
  title: string;
  description: string;
  required_skills: string[];
  budget_min: number | null;
  budget_max: number | null;
  type: 'fixed' | 'hourly';
}

export const smartMatchResultSchema = z.object({
  ranked: z
    .array(
      z.object({
        user_id: z.string(),
        skill_fit: z.number().min(0).max(100),
        portfolio_quality: z.number().min(0).max(100),
        rating: z.number().min(0).max(100),
        budget_alignment: z.number().min(0).max(100),
        overall: z.number().min(0).max(100),
        reasoning: z.string().max(400),
      }),
    )
    .max(10),
});

export type SmartMatchResult = z.infer<typeof smartMatchResultSchema>;

const FALLBACK: SmartMatchResult = { ranked: [] };

const SYSTEM = `You are a hiring matchmaker for a freelance marketplace. Given a project and candidates, you must rank them honestly. Penalize mismatched skills, weak portfolios, and budget misalignment. Reward verified badges, strong ratings, and clear domain fit.`;

export async function runSmartMatch(args: {
  project: MatchProjectInput;
  candidates: MatchCandidate[];
}): Promise<{ result: SmartMatchResult; fallback: boolean }> {
  if (args.candidates.length === 0) return { result: FALLBACK, fallback: false };

  const candidateBlock = args.candidates
    .map(
      (c, i) =>
        `--- Candidate ${i + 1} (id=${c.user_id}) ---
Name: ${c.name ?? 'unknown'}
Skills: ${c.skills.join(', ') || 'none'}
Rate: ₹${c.hourly_rate ?? '?'}/hr
Avg rating: ${c.rating_avg ?? 'no reviews'} (${c.completed_contracts} contracts)
Verified badges: ${c.badges.join(', ') || 'none'}
Portfolio items: ${c.portfolio_count}
Bio: ${(c.bio ?? '').slice(0, 300)}`,
    )
    .join('\n\n');

  const prompt = `Project:
Title: ${args.project.title}
Required skills: ${args.project.required_skills.join(', ')}
Budget: ${args.project.budget_min ?? '?'} – ${args.project.budget_max ?? '?'} INR (${args.project.type})
Description: ${args.project.description.slice(0, 1500)}

Candidates:
${candidateBlock}

Rank ALL candidates. Return JSON:
{
  "ranked": [
    {
      "user_id": "<id from candidate>",
      "skill_fit": 0-100,
      "portfolio_quality": 0-100,
      "rating": 0-100,
      "budget_alignment": 0-100,
      "overall": 0-100,
      "reasoning": "1-2 sentence explanation of strengths/weaknesses for THIS project"
    }
  ]
}

Order ranked[] by overall descending. Be honest — bad candidates should get low scores.`;

  const { data, fallback } = await runClaude({
    model: 'fast',
    system: SYSTEM,
    prompt,
    schema: smartMatchResultSchema,
    fallback: FALLBACK,
    maxTokens: 2000,
    timeoutMs: 25_000,
  });

  return { result: data, fallback };
}
