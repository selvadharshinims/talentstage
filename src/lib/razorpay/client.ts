import 'server-only';

import Razorpay from 'razorpay';
import { createHmac } from 'crypto';

let _client: Razorpay | null = null;
export function getRazorpayClient(): Razorpay {
  if (_client) return _client;
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) throw new Error('Razorpay keys missing');
  _client = new Razorpay({ key_id, key_secret });
  return _client;
}

export interface CreateOrderArgs {
  amountInPaise: number;
  receipt: string;
  notes?: Record<string, string>;
}

export async function createSandboxOrder(args: CreateOrderArgs) {
  const rzp = getRazorpayClient();
  return rzp.orders.create({
    amount: args.amountInPaise,
    currency: 'INR',
    receipt: args.receipt,
    notes: args.notes ?? {},
    payment_capture: true,
  });
}

/**
 * Verify Razorpay payment signature from checkout client callback.
 * https://razorpay.com/docs/payments/server-integration/nodejs/payment-gateway/build-integration/#16-verify-the-payment-signature
 */
export function verifyCheckoutSignature(args: {
  order_id: string;
  payment_id: string;
  signature: string;
}): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  const expected = createHmac('sha256', secret)
    .update(`${args.order_id}|${args.payment_id}`)
    .digest('hex');
  return expected === args.signature;
}

/**
 * Verify Razorpay webhook signature using webhook secret.
 * https://razorpay.com/docs/webhooks/validate-test/
 */
export function verifyWebhookSignature(args: { body: string; signature: string }): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return false;
  const expected = createHmac('sha256', secret).update(args.body).digest('hex');
  return expected === args.signature;
}
