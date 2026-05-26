import { z } from 'zod';

export const projectTypeSchema = z.enum(['fixed', 'hourly']);

export const createProjectSchema = z
  .object({
    title: z.string().min(8).max(120),
    description: z.string().min(50).max(5000),
    required_skills: z.array(z.string().min(1).max(40)).min(1).max(20),
    budget_min: z.number().nonnegative(),
    budget_max: z.number().positive(),
    deadline: z.string().optional(),
    type: projectTypeSchema.default('fixed'),
  })
  .refine((d) => d.budget_max >= d.budget_min, {
    message: 'budget_max must be >= budget_min',
    path: ['budget_max'],
  });

export const scopingAssistantSchema = z.object({
  raw_idea: z.string().min(20).max(2000),
});

export const scopingAssistantResultSchema = z.object({
  title: z.string(),
  description: z.string(),
  deliverables: z.array(z.string()),
  suggested_timeline_days: z.number().int().positive(),
  budget_range_min: z.number().nonnegative(),
  budget_range_max: z.number().positive(),
  required_skills: z.array(z.string()),
});

export const budgetSuggestionResultSchema = z.object({
  budget_range_min: z.number().nonnegative(),
  budget_range_max: z.number().positive(),
  reasoning: z.string(),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type ScopingAssistantInput = z.infer<typeof scopingAssistantSchema>;
export type ScopingAssistantResult = z.infer<typeof scopingAssistantResultSchema>;
export type BudgetSuggestionResult = z.infer<typeof budgetSuggestionResultSchema>;
