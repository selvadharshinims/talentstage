import { NextResponse } from 'next/server';
import { requireApiUser, apiError } from '@/lib/auth/api-guard';
import { submitMilestoneSchema } from '@/lib/validations/milestones';

export async function POST(req: Request, ctx: { params: { id: string } }) {
  const { error, supabase } = await requireApiUser();
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError('invalid_json', 400);
  }
  const parsed = submitMilestoneSchema.safeParse(body);
  if (!parsed.success) return apiError('invalid_input', 400, parsed.error.flatten());

  const { error: rpcErr } = await supabase.rpc('submit_milestone', {
    milestone_uuid: ctx.params.id,
    deliverables: parsed.data.deliverable_urls,
  });
  if (rpcErr) {
    const msg = rpcErr.message;
    if (msg.includes('not_found')) return apiError('not_found', 404);
    if (msg.includes('unauthorized')) return apiError('forbidden', 403);
    if (msg.includes('not_pending')) return apiError('invalid_state', 409);
    return apiError('db_error', 500, msg);
  }
  return NextResponse.json({ ok: true });
}
