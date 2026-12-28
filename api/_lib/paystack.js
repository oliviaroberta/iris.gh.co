import crypto from 'node:crypto';

const PAYSTACK_BASE = 'https://api.paystack.co';
const TIMEOUT_MS = 20_000;

export class PaystackConfigError extends Error {}

function secretKey() {
  const key = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (!key) throw new PaystackConfigError('PAYSTACK_SECRET_KEY is not set.');
  return key;
}

export const isTestMode = () => (process.env.PAYSTACK_SECRET_KEY || '').startsWith('sk_test_');

// Calls Paystack and always resolves to { httpStatus, body }. Network failures and
// timeouts reject, so callers can tell "Paystack said no" from "we don't know".
export async function paystackRequest(path, { method = 'GET', body } = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${PAYSTACK_BASE}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${secretKey()}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    let json = null;
    try { json = await response.json(); } catch { json = null; }
    return { httpStatus: response.status, body: json };
  } finally {
    clearTimeout(timeout);
  }
}

// Turns a Paystack charge/transaction status into one of our states.
//   paid               money received
//   awaiting_approval  prompt sent, customer must enter their PIN on their phone
//   needs_otp          customer must type a code (some networks send one by SMS)
//   failed             declined, cancelled, timed out or insufficient funds
//   pending            still processing, check again shortly
export function mapPaystackStatus(status) {
  switch (status) {
    case 'success': return 'paid';
    case 'pay_offline': return 'awaiting_approval';
    case 'send_otp': return 'needs_otp';
    case 'failed':
    case 'abandoned':
    case 'reversed':
    case 'timeout': return 'failed';
    default: return 'pending';
  }
}

export function friendlyFailure(data) {
  const text = String(data?.gateway_response || data?.message || '').toLowerCase();
  if (text.includes('insufficient')) return 'The payment did not go through: not enough money in the wallet.';
  if (text.includes('time') || text.includes('expired')) return 'The payment request timed out before it was approved.';
  if (text.includes('declin') || text.includes('cancel') || text.includes('reject')) return 'The payment was declined on the phone.';
  if (text.includes('pin')) return 'The PIN was not accepted.';
  return 'The payment did not go through.';
}

export function verifyWebhookSignature(rawBody, signature) {
  const key = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (!key || typeof signature !== 'string' || !signature) return false;
  const expected = crypto.createHmac('sha512', key).update(rawBody).digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(signature, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// A verified transaction must be in cedis and for exactly the amount we asked for.
export function verifiedPaymentProblem(data) {
  if (data?.currency !== 'GHS') return 'Unexpected currency.';
  const expected = Number(data?.metadata?.total_pesewas);
  if (!Number.isFinite(expected) || Number(data?.amount) !== expected) return 'Amount paid does not match the order total.';
  return null;
}
