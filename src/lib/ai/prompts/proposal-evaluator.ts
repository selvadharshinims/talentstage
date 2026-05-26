import 'server-only';

import { runClaude } from '@/lib/ai/client';
import { proposalAiScoreSchema, type ProposalAiScore } from '@/lib/validations/proposals';

interface EvaluateInput {
  project: {
    title: string;
    description: string;
    required_skills: string[];
    budget_min: number | null;
    budget_max: number | null;
    type: 'fixed' | 'hourly';
  };
  proposal: {
    bid_amount: number;
    timeline_days: number;
    cover_message: string;
  };
  freelancer: {
    name: string | null;
    skills: string[];
    rating_avg: number | null;
    completed_contracts: number;
  };
}

const SYSTEM = `You are a strict freelance hiring expert. You score proposals on relevance, clarity, and value-for-money. Be honest, blunt, and concise.`;

const FALLBACK: ProposalAiScore = {
  relevance_score: 5,
  clarity_score: 5,
  value_score: 5,
  overall_score: 5,
  red_flags: [],
  highlight: 'AI scoring temporarily unavailable.',
};

export async function evaluateProposal(input: EvaluateInput): Promise<{
  score: ProposalAiScore;
  fallback: boolean;
}> {
  const prompt = `Project:
Title: ${input.project.title}
Required skills: ${input.project.required_skills.join(', ')}
Budget: ${input.project.budget_min ?? '?'} – ${input.project.budget_max ?? '?'} INR (${input.project.type})
Description: ${input.project.description.slice(0, 1500)}

Freelancer:
Name: ${input.freelancer.name ?? 'unknown'}
Skills: ${input.freelancer.skills.join(', ') || 'none listed'}
Avg rating: ${input.freelancer.rating_avg ?? 'no reviews yet'}
Completed contracts: ${input.freelancer.completed_contracts}

Proposal:
Bid: ₹${input.proposal.bid_amount}
Timeline: ${input.proposal.timeline_days} days
Cover message: ${input.proposal.cover_message.slice(0, 1500)}

Score this proposal. Return JSON with EXACTLY these keys:
{
  "relevance_score": number 0-10,   // how well freelancer skills + cover fit the brief
  "clarity_score": number 0-10,     // how clear and specific the cover message is
  "value_score": number 0-10,       // bid vs. budget vs. expected effort
  "overall_score": number 0-10,     // weighted overall
  "red_flags": string[],            // generic phrases, mismatched skills, unrealistic timeline
  "highlight": string               // one-line strength (or weakness if no strengths)
}`;

  const { data, fallback } = await runClaude({
    model: 'fast',
    system: SYSTEM,
    prompt,
    schema: proposalAiScoreSchema,
    fallback: FALLBACK,
    maxTokens: 512,
    timeoutMs: 15_000,
  });

  return { score: data, fallback };
}
