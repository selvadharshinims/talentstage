import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireApiUser, apiError } from '@/lib/auth/api-guard';
import { suggestBudget } from '@/lib/ai/prompts/scoping-assistant';

const schema = z.object({
  title: z.string().min(3),
  description: z.string().min(20),
  required_skills: z.array(z.string()),
  type: z.enum(['fixed', 'hourly']),
});

export async function POST(req: Request) {
  const { error, supabase } = await requireApiUser();
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError('invalid_json', 400);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return apiError('invalid_input', 400, parsed.error.flatten());

  // Find comparable past projects with overlapping skills.
  const { data: comps } = await supabase
    .from('projects')
    .select('title, budget_min, budget_max')
    .overlaps('required_skills', parsed.data.required_skills)
    .not('budget_min', 'is', null)
    .not('budget_max', 'is', null)
    .limit(5);

  const { result, fallback } = await suggestBudget({
    ...parsed.data,
    comparables: (comps ?? []).map((c) => ({
      title: c.title,
      budget_min: Number(c.budget_min),
      budget_max: Number(c.budget_max),
    })),
  });
  return NextResponse.json({ suggestion: result, fallback });
}
