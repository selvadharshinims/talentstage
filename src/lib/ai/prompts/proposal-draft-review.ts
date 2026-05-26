import 'server-only';

import { runClaude } from '@/lib/ai/client';
import {
  proposalDraftReviewResultSchema,
  type ProposalDraftReviewResult,
} from '@/lib/validations/proposals';

const SYSTEM = `You help freelancers write stronger proposals. Be concrete and short. Avoid generic advice.`;

const FALLBACK: ProposalDraftReviewResult = {
  suggestions: ['AI nudges temporarily unavailable. Submit your proposal as-is.'],
  warnings: [],
};

export async function reviewProposalDraft(args: {
  project: { title: string; description: string; required_skills: string[]; budget_min: number | null; budget_max: number | null };
  draft: { bid_amount: number; timeline_days: number; cover_message: string };
}): Promise<{ result: ProposalDraftReviewResult; fallback: boolean }> {
  const prompt = `Project:
Title: ${args.project.title}
Required skills: ${args.project.required_skills.join(', ')}
Budget: ₹${args.project.budget_min ?? '?'} – ${args.project.budget_max ?? '?'}
Brief: ${args.project.description.slice(0, 1500)}

Freelancer's DRAFT proposal:
Bid: ₹${args.draft.bid_amount}
Timeline: ${args.draft.timeline_days} days
Cover message:
"${args.draft.cover_message}"

Review the draft. Return JSON:
{
  "suggestions": ["3-6 short, specific improvements to the cover message"],
  "improved_cover_message": "optional rewritten version (keep it under 2000 chars)",
  "warnings": ["if bid is unrealistic, timeline is too aggressive, or cover is generic, flag here"]
}`;

  const { data, fallback } = await runClaude({
    model: 'fast',
    system: SYSTEM,
    prompt,
    schema: proposalDraftReviewResultSchema,
    fallback: FALLBACK,
    maxTokens: 1000,
    timeoutMs: 15_000,
  });

  return { result: data, fallback };
}
