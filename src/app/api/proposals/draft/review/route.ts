import { NextResponse } from 'next/server';
import { requireApiUser, apiError } from '@/lib/auth/api-guard';
import { proposalDraftReviewSchema } from '@/lib/validations/proposals';
import { reviewProposalDraft } from '@/lib/ai/prompts/proposal-draft-review';

export async function POST(req: Request) {
  const { error, supabase } = await requireApiUser();
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError('invalid_json', 400);
  }
  const parsed = proposalDraftReviewSchema.safeParse(body);
  if (!parsed.success) return apiError('invalid_input', 400, parsed.error.flatten());

  const { data: project } = await supabase
    .from('projects')
    .select('title, description, required_skills, budget_min, budget_max')
    .eq('id', parsed.data.project_id)
    .maybeSingle();
  if (!project) return apiError('project_not_found', 404);

  const { result, fallback } = await reviewProposalDraft({
    project,
    draft: {
      bid_amount: parsed.data.bid_amount,
      timeline_days: parsed.data.timeline_days,
      cover_message: parsed.data.cover_message,
    },
  });
  return NextResponse.json({ review: result, fallback });
}
