import { NextResponse } from 'next/server';
import { requireApiUser, apiError } from '@/lib/auth/api-guard';
import { createProposalSchema } from '@/lib/validations/proposals';
import { evaluateProposal } from '@/lib/ai/prompts/proposal-evaluator';

export async function POST(req: Request) {
  const { error, user, supabase } = await requireApiUser();
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError('invalid_json', 400);
  }
  const parsed = createProposalSchema.safeParse(body);
  if (!parsed.success) return apiError('invalid_input', 400, parsed.error.flatten());

  // Fetch project + freelancer context for AI scoring.
  const [{ data: project }, { data: profile }, { data: contractsAgg }, { data: reviewsAgg }] = await Promise.all([
    supabase.from('projects').select('*').eq('id', parsed.data.project_id).maybeSingle(),
    supabase.from('freelancer_profiles').select('skills').eq('user_id', user.id).maybeSingle(),
    supabase.from('contracts').select('id', { count: 'exact', head: true }).eq('freelancer_id', user.id).eq('status', 'completed'),
    supabase.from('reviews').select('rating').eq('reviewee_id', user.id),
  ]);

  if (!project) return apiError('project_not_found', 404);
  if (project.status !== 'open') return apiError('project_not_open', 409);

  const ratingAvg =
    reviewsAgg && reviewsAgg.length > 0
      ? reviewsAgg.reduce((s, r) => s + r.rating, 0) / reviewsAgg.length
      : null;

  const { data: userRow } = await supabase.from('users').select('name').eq('id', user.id).maybeSingle();

  const { score: ai_score } = await evaluateProposal({
    project: {
      title: project.title,
      description: project.description,
      required_skills: project.required_skills,
      budget_min: project.budget_min,
      budget_max: project.budget_max,
      type: project.type,
    },
    proposal: {
      bid_amount: parsed.data.bid_amount,
      timeline_days: parsed.data.timeline_days,
      cover_message: parsed.data.cover_message,
    },
    freelancer: {
      name: userRow?.name ?? null,
      skills: profile?.skills ?? [],
      rating_avg: ratingAvg,
      completed_contracts: contractsAgg?.length ?? 0,
    },
  });

  const { data, error: insErr } = await supabase
    .from('proposals')
    .insert({
      project_id: parsed.data.project_id,
      freelancer_id: user.id,
      bid_amount: parsed.data.bid_amount,
      timeline_days: parsed.data.timeline_days,
      cover_message: parsed.data.cover_message,
      ai_score,
    })
    .select()
    .single();
  if (insErr) {
    if (insErr.code === '23505') return apiError('duplicate_proposal', 409);
    return apiError('db_error', 500, insErr.message);
  }

  return NextResponse.json({ proposal: data }, { status: 201 });
}
