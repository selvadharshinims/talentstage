import 'server-only';

import { z } from 'zod';
import { runClaude } from '@/lib/ai/client';

export const portfolioReviewSchema = z.object({
  overall_score: z.number().min(0).max(100),
  categories: z.object({
    bio: z.number().min(0).max(100),
    portfolio: z.number().min(0).max(100),
    skills: z.number().min(0).max(100),
    presentation: z.number().min(0).max(100),
  }),
  action_items: z.array(z.string()).max(15),
  strengths: z.array(z.string()).max(8),
});

export type PortfolioReviewResult = z.infer<typeof portfolioReviewSchema>;

const FALLBACK: PortfolioReviewResult = {
  overall_score: 50,
  categories: { bio: 50, portfolio: 50, skills: 50, presentation: 50 },
  action_items: ['AI reviewer temporarily unavailable. Please try again in a moment.'],
  strengths: [],
};

const SYSTEM = `You are an expert freelance portfolio reviewer. Be specific, actionable, and brutally honest. Reward measurable outcomes, case-study structure, and live links. Penalize vague bios, missing artifacts, and generic descriptions.`;

interface ReviewInput {
  user: { name: string | null; bio: string | null; hourly_rate: number | null };
  skills: string[];
  badges: string[];
  portfolio: Array<{
    title: string;
    description: string | null;
    tech_stack: string[];
    live_link: string | null;
    media_count: number;
  }>;
}

export async function reviewPortfolio(input: ReviewInput): Promise<{
  result: PortfolioReviewResult;
  fallback: boolean;
}> {
  const portfolioBlock = input.portfolio
    .map(
      (p, i) =>
        `${i + 1}. "${p.title}" — tech: ${p.tech_stack.join(', ') || 'none'}; live link: ${p.live_link ? 'yes' : 'NO'}; media: ${p.media_count}; description: ${(p.description ?? '(empty)').slice(0, 200)}`,
    )
    .join('\n');

  const prompt = `Freelancer profile:
Name: ${input.user.name ?? 'unknown'}
Hourly rate: ₹${input.user.hourly_rate ?? '?'}
Bio: ${input.user.bio ?? '(empty)'}
Skills (${input.skills.length}): ${input.skills.join(', ')}
Verified badges: ${input.badges.join(', ') || 'none'}

Portfolio (${input.portfolio.length} items):
${portfolioBlock || '(no portfolio items)'}

Review this freelancer's profile. Return JSON:
{
  "overall_score": 0-100,
  "categories": {
    "bio": 0-100,
    "portfolio": 0-100,
    "skills": 0-100,
    "presentation": 0-100
  },
  "action_items": ["specific, actionable improvements"],
  "strengths": ["what's already working"]
}

Each action_item should be ONE clear instruction (e.g., "Add measurable outcomes to your bio — 'reduced load time by 40%' beats 'optimized performance'.").`;

  const { data, fallback } = await runClaude({
    model: 'quality',
    system: SYSTEM,
    prompt,
    schema: portfolioReviewSchema,
    fallback: FALLBACK,
    maxTokens: 1500,
    timeoutMs: 30_000,
  });

  return { result: data, fallback };
}
