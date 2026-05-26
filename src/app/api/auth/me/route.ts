import { NextResponse } from 'next/server';
import { requireApiUser, apiError } from '@/lib/auth/api-guard';
import { updateProfileSchema } from '@/lib/validations/auth';

export async function GET() {
  const { error, user, supabase } = await requireApiUser();
  if (error) return error;
  const { data, error: dbErr } = await supabase.from('users').select('*').eq('id', user.id).single();
  if (dbErr) return apiError('db_error', 500, dbErr.message);
  return NextResponse.json({ user: data });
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
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) return apiError('invalid_input', 400, parsed.error.flatten());

  const { data, error: updErr } = await supabase
    .from('users')
    .update(parsed.data)
    .eq('id', user.id)
    .select()
    .single();
  if (updErr) return apiError('db_error', 500, updErr.message);
  return NextResponse.json({ user: data });
}
