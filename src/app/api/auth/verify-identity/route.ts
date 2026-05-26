import { NextResponse } from 'next/server';
import { requireApiUser, apiError } from '@/lib/auth/api-guard';
import { verifyIdentitySchema } from '@/lib/validations/auth';

/**
 * MOCK: For the hackathon demo, identity verification is mocked.
 * Real implementation would queue a manual review job + send to a verification service.
 */
export async function POST(req: Request) {
  const { error, user, supabase } = await requireApiUser();
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError('invalid_json', 400);
  }
  const parsed = verifyIdentitySchema.safeParse(body);
  if (!parsed.success) return apiError('invalid_input', 400, parsed.error.flatten());

  // Simulate background review delay (5s) before marking verified.
  await new Promise((r) => setTimeout(r, 5000));

  const { error: updErr } = await supabase
    .from('users')
    .update({ verified: true })
    .eq('id', user.id);
  if (updErr) return apiError('db_error', 500, updErr.message);

  // Trigger completeness score recompute.
  await supabase.rpc('compute_completeness_score', { target_user_id: user.id });

  return NextResponse.json({ ok: true, verified: true, method: parsed.data.method });
}
