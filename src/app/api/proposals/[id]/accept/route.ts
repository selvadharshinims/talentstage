import { NextResponse } from 'next/server';
import { requireApiUser, apiError } from '@/lib/auth/api-guard';

export async function POST(_req: Request, ctx: { params: { id: string } }) {
  const { error, supabase } = await requireApiUser();
  if (error) return error;

  const { data, error: rpcErr } = await supabase.rpc('accept_proposal', {
    proposal_uuid: ctx.params.id,
  });
  if (rpcErr) {
    const msg = rpcErr.message;
    if (msg.includes('proposal_not_found')) return apiError('not_found', 404);
    if (msg.includes('unauthorized')) return apiError('forbidden', 403);
    if (msg.includes('proposal_not_pending')) return apiError('proposal_not_pending', 409);
    if (msg.includes('project_not_open')) return apiError('project_not_open', 409);
    return apiError('db_error', 500, msg);
  }

  return NextResponse.json({ contract_id: data }, { status: 201 });
}
