import { NextResponse } from 'next/server';
import { verifyWebhookSignature } from '@/lib/razorpay/client';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { commissionBreakdown } from '@/lib/utils';

export async function POST(req: Request) {
  const signature = req.headers.get('x-razorpay-signature');
  if (!signature) return NextResponse.json({ error: 'no_signature' }, { status: 400 });

  const body = await req.text();
  if (!verifyWebhookSignature({ body, signature })) {
    return NextResponse.json({ error: 'bad_signature' }, { status: 401 });
  }

  let payload: { event?: string; payload?: { payment?: { entity?: Record<string, unknown> } } };
  try {
    payload = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: 'bad_json' }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();

  if (payload.event === 'payment.captured') {
    const payment = payload.payload?.payment?.entity ?? {};
    const orderId = String(payment.order_id ?? '');
    const paymentId = String(payment.id ?? '');
    const notes = (payment.notes ?? {}) as Record<string, string>;
    const milestoneId = notes.milestone_id;

    if (milestoneId) {
      const { data: m } = await admin
        .from('milestones')
        .select('*, contracts:contract_id(freelancer_id)')
        .eq('id', milestoneId)
        .maybeSingle();
      if (m && m.contracts) {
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
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
        });
        await admin.rpc('maybe_complete_contract', { contract_uuid: m.contract_id });
      }
    }
  }

  return NextResponse.json({ received: true });
}
