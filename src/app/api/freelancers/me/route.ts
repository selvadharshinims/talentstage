import { NextResponse } from 'next/server';
import { requireApiUser, apiError } from '@/lib/auth/api-guard';
import { freelancerProfileSchema } from '@/lib/validations/profile';

export async function GET() {
  const { error, user, supabase } = await requireApiUser();
  if (error) return error;
  const { data, error: dbErr } = await supabase
    .from('freelancer_profiles')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();
  if (dbErr) return apiError('db_error', 500, dbErr.message);
  return NextResponse.json({ profile: data });
}

export async function PUT(req: Request) {
  const { error, user, supabase } = await requireApiUser();
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError('invalid_json', 400);
  }
  const parsed = freelancerProfileSchema.safeParse(body);
  if (!parsed.success) return apiError('invalid_input', 400, parsed.error.flatten());

  const { data, error: upErr } = await supabase
    .from('freelancer_profiles')
    .upsert({ user_id: user.id, ...parsed.data })
    .select()
    .single();
  if (upErr) return apiError('db_error', 500, upErr.message);

  await supabase.rpc('compute_completeness_score', { target_user_id: user.id });

  return NextResponse.json({ profile: data });
}
