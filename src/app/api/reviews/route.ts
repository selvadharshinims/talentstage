import { NextResponse } from 'next/server';
import { requireApiUser, apiError } from '@/lib/auth/api-guard';
import { reviewSchema } from '@/lib/validations/milestones';

export async function POST(req: Request) {
  const { error, user, supabase } = await requireApiUser();
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError('invalid_json', 400);
  }
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) return apiError('invalid_input', 400, parsed.error.flatten());

  const { data, error: insErr } = await supabase
    .from('reviews')
    .insert({
      contract_id: parsed.data.contract_id,
      reviewee_id: parsed.data.reviewee_id,
      reviewer_id: user.id,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
    })
    .select()
    .single();
  if (insErr) {
    if (insErr.code === '23505') return apiError('already_reviewed', 409);
    return apiError('db_error', 500, insErr.message);
  }
  return NextResponse.json({ review: data }, { status: 201 });
}
