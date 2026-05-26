import { NextResponse } from 'next/server';
import { requireApiUser, apiError } from '@/lib/auth/api-guard';
import { portfolioProjectSchema } from '@/lib/validations/profile';

export async function PUT(req: Request, ctx: { params: { id: string } }) {
  const { error, user, supabase } = await requireApiUser();
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError('invalid_json', 400);
  }
  const parsed = portfolioProjectSchema.partial().safeParse(body);
  if (!parsed.success) return apiError('invalid_input', 400, parsed.error.flatten());

  const { data, error: upErr } = await supabase
    .from('portfolio_projects')
    .update(parsed.data)
    .eq('id', ctx.params.id)
    .eq('user_id', user.id)
    .select()
    .single();
  if (upErr) return apiError('db_error', 500, upErr.message);
  return NextResponse.json({ project: data });
}

export async function DELETE(_req: Request, ctx: { params: { id: string } }) {
  const { error, user, supabase } = await requireApiUser();
  if (error) return error;

  const { error: delErr } = await supabase
    .from('portfolio_projects')
    .delete()
    .eq('id', ctx.params.id)
    .eq('user_id', user.id);
  if (delErr) return apiError('db_error', 500, delErr.message);

  await supabase.rpc('compute_completeness_score', { target_user_id: user.id });
  return new NextResponse(null, { status: 204 });
}
