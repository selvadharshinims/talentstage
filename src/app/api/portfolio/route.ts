import { NextResponse } from 'next/server';
import { requireApiUser, apiError } from '@/lib/auth/api-guard';
import { portfolioProjectSchema } from '@/lib/validations/profile';

export async function GET() {
  const { error, user, supabase } = await requireApiUser();
  if (error) return error;
  const { data, error: dbErr } = await supabase
    .from('portfolio_projects')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });
  if (dbErr) return apiError('db_error', 500, dbErr.message);
  return NextResponse.json({ projects: data ?? [] });
}

export async function POST(req: Request) {
  const { error, user, supabase } = await requireApiUser();
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError('invalid_json', 400);
  }
  const parsed = portfolioProjectSchema.safeParse(body);
  if (!parsed.success) return apiError('invalid_input', 400, parsed.error.flatten());

  const { data, error: insErr } = await supabase
    .from('portfolio_projects')
    .insert({ ...parsed.data, user_id: user.id })
    .select()
    .single();
  if (insErr) return apiError('db_error', 500, insErr.message);

  await supabase.rpc('compute_completeness_score', { target_user_id: user.id });

  return NextResponse.json({ project: data }, { status: 201 });
}
