import { NextResponse } from 'next/server';
import { requireApiUser, apiError } from '@/lib/auth/api-guard';
import { createMilestoneSchema } from '@/lib/validations/milestones';

export async function POST(req: Request) {
  const { error, supabase } = await requireApiUser();
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError('invalid_json', 400);
  }
  const parsed = createMilestoneSchema.safeParse(body);
  if (!parsed.success) return apiError('invalid_input', 400, parsed.error.flatten());

  const { data, error: insErr } = await supabase
    .from('milestones')
    .insert(parsed.data)
    .select()
    .single();
  if (insErr) {
    if (insErr.code === '42501') return apiError('forbidden', 403);
    return apiError('db_error', 500, insErr.message);
  }
  return NextResponse.json({ milestone: data }, { status: 201 });
}
