import { z } from 'zod';

export const createProposalSchema = z.object({
  project_id: z.string().uuid(),
  bid_amount: z.number().positive().max(10_000_000),
  timeline_days: z.number().int().positive().max(365),
  cover_message: z.string().min(50).max(2000),
});

export const proposalDraftReviewSchema = z.object({
  project_id: z.string().uuid(),
  bid_amount: z.number().positive(),
  timeline_days: z.number().int().positive(),
  cover_message: z.string().min(1).max(2000),
});

export const proposalAiScoreSchema = z.object({
  relevance_score: z.number().min(0).max(10),
  clarity_score: z.number().min(0).max(10),
  value_score: z.number().min(0).max(10),
  overall_score: z.number().min(0).max(10),
  red_flags: z.array(z.string()).max(10),
  highlight: z.string().max(300),
});

export const proposalDraftReviewResultSchema = z.object({
  suggestions: z.array(z.string()).max(8),
  improved_cover_message: z.string().max(2200).optional(),
  warnings: z.array(z.string()).max(5),
});

export type CreateProposalInput = z.infer<typeof createProposalSchema>;
export type ProposalAiScore = z.infer<typeof proposalAiScoreSchema>;
export type ProposalDraftReviewResult = z.infer<typeof proposalDraftReviewResultSchema>;
