import { z } from 'zod';

export const createMilestoneSchema = z.object({
  contract_id: z.string().uuid(),
  title: z.string().min(3).max(120),
  amount: z.number().positive(),
  due_date: z.string().optional(),
});

export const submitMilestoneSchema = z.object({
  deliverable_urls: z.array(z.string().url()).min(1).max(10),
});

export const reviewSchema = z.object({
  contract_id: z.string().uuid(),
  reviewee_id: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(2000).optional(),
});

export type CreateMilestoneInput = z.infer<typeof createMilestoneSchema>;
export type SubmitMilestoneInput = z.infer<typeof submitMilestoneSchema>;
export type ReviewInput = z.infer<typeof reviewSchema>;
