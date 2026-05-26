import { NextResponse } from 'next/server';
import { requireApiUser, apiError } from '@/lib/auth/api-guard';
import { setRoleSchema } from '@/lib/validations/auth';

export async function POST(req: Request) {
  const { error, user, supabase } = await requireApiUser();
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError('invalid_json', 400);
  }
  const parsed = setRoleSchema.safeParse(body);
  if (!parsed.success) return apiError('invalid_input', 400, parsed.error.flatten());

  const { error: updErr } = await supabase
    .from('users')
    .update({ role: parsed.data.role })
    .eq('id', user.id);
  if (updErr) return apiError('db_error', 500, updErr.message);

  // If freelancer, ensure a profile row exists.
  if (parsed.data.role === 'freelancer' || parsed.data.role === 'both') {
    await supabase
      .from('freelancer_profiles')
      .upsert({ user_id: user.id }, { onConflict: 'user_id', ignoreDuplicates: true });
  }

  return NextResponse.json({ ok: true });
}
