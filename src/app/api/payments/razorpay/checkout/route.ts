import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireApiUser, apiError } from '@/lib/auth/api-guard';
import { createSandboxOrder } from '@/lib/razorpay/client';

const schema = z.object({
  milestone_id: z.string().uuid(),
});

/**
 * Create a Razorpay sandbox order for a milestone amount.
 * Returns order details the client uses to launch Razorpay Checkout.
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
  const parsed = schema.safeParse(body);
  if (!parsed.success) return apiError('invalid_input', 400, parsed.error.flatten());

  const { data: milestone } = await supabase
    .from('milestones')
    .select('*, contracts:contract_id(client_id, freelancer_id)')
    .eq('id', parsed.data.milestone_id)
    .maybeSingle();
  if (!milestone || !milestone.contracts) return apiError('not_found', 404);
  if (milestone.contracts.client_id !== user.id) return apiError('forbidden', 403);
  if (milestone.status !== 'submitted') return apiError('invalid_state', 409);

  const amountInPaise = Math.round(Number(milestone.amount) * 100);
  try {
    const order = await createSandboxOrder({
      amountInPaise,
      receipt: `ms_${milestone.id.slice(0, 16)}`,
      notes: { milestone_id: milestone.id, contract_id: milestone.contract_id },
    });
    return NextResponse.json({
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      key_id: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    });
  } catch (e) {
    return apiError('razorpay_error', 500, e instanceof Error ? e.message : 'unknown');
  }
}
