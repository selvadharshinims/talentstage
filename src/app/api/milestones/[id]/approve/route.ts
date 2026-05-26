import { NextResponse } from 'next/server';
import { requireApiUser, apiError } from '@/lib/auth/api-guard';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { commissionBreakdown } from '@/lib/utils';

/**
 * Approve a milestone. For the hackathon demo, this also simulates the payout
 * directly (no actual Razorpay roundtrip needed for the demo flow). In a real
 * deploy, approve would just mark approved and the payment route would handle
 * the payout via Razorpay's RazorpayX payouts API.
 */
export async function POST(_req: Request, ctx: { params: { id: string } }) {
  const { error, user, supabase } = await requireApiUser();
  if (error) return error;

  // Move milestone to approved using state-machine RPC.
  const { error: rpcErr } = await supabase.rpc('approve_milestone', {
    milestone_uuid: ctx.params.id,
  });
  if (rpcErr) {
    const msg = rpcErr.message;
    if (msg.includes('not_found')) return apiError('not_found', 404);
    if (msg.includes('unauthorized')) return apiError('forbidden', 403);
    if (msg.includes('not_submitted')) return apiError('invalid_state', 409);
    return apiError('db_error', 500, msg);
  }

  // Simulate payout: mark paid, record transaction, maybe complete contract.
  const admin = createSupabaseAdminClient();
  const { data: m } = await admin
    .from('milestones')
    .select('*, contracts:contract_id(id, freelancer_id, client_id)')
    .eq('id', ctx.params.id)
    .single();
  if (!m || !m.contracts) return apiError('not_found', 404);

  const amount = Number(m.amount);
  const { commission, net } = commissionBreakdown(amount);

  await admin
    .from('milestones')
    .update({ status: 'paid', paid_at: new Date().toISOString() })
    .eq('id', m.id);

  await admin.from('transactions').insert({
    contract_id: m.contract_id,
    milestone_id: m.id,
    user_id: m.contracts.freelancer_id,
    amount,
    commission,
    net_amount: net,
    type: 'payout',
    metadata: { sandbox: true, approved_by: user.id },
  });

  await admin.rpc('maybe_complete_contract', { contract_uuid: m.contract_id });

  return NextResponse.json({ ok: true, paid: true, net_amount: net, commission });
}
