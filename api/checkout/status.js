// GET /api/checkout/status?reference=IRIS-...
// The checkout page polls this while the customer approves the prompt on their phone.
// Paystack is the source of truth: an order only counts as paid once Paystack verifies it.

import { isValidReference, methodNotAllowed, sendJson } from '../_lib/http.js';
import { friendlyFailure, mapPaystackStatus, paystackRequest, PaystackConfigError, verifiedPaymentProblem } from '../_lib/paystack.js';
import { markOrder } from '../_lib/orders-store.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
  const reference = req.query?.reference ?? new URL(req.url, 'http://localhost').searchParams.get('reference');
  if (!isValidReference(reference)) return sendJson(res, 400, { ok: false, error: 'Unknown payment.' });

  let result;
  try {
    result = await paystackRequest(`/transaction/verify/${encodeURIComponent(reference)}`);
  } catch (error) {
    if (error instanceof PaystackConfigError) return sendJson(res, 503, { ok: false, error: 'Online payment is not switched on yet.' });
    return sendJson(res, 200, { ok: true, reference, state: 'pending' });
  }

  const data = result.body?.data;
  if (!result.body?.status || !data) {
    // Paystack can briefly not know a brand-new reference. Treat as still pending.
    return sendJson(res, 200, { ok: true, reference, state: 'pending' });
  }

  let state = mapPaystackStatus(data.status);
  // While a transaction is open, Paystack reports send_otp / pay_offline here too.
  if (state === 'awaiting_approval') state = 'pending';

  if (state === 'paid') {
    const problem = verifiedPaymentProblem(data);
    if (problem) {
      console.error('Payment verification mismatch', reference, problem, data.amount, data.metadata?.total_pesewas);
      return sendJson(res, 200, { ok: true, reference, state: 'review', message: 'We received a payment but need to check it. We will contact you shortly.' });
    }
    try { await markOrder(reference, 'Paid', { paidAt: data.paid_at, message: data.gateway_response }); } catch (error) { console.error('Could not mark order paid', reference, error.message); }
    return sendJson(res, 200, { ok: true, reference, state, amount: data.amount / 100 });
  }

  if (state === 'failed') {
    try { await markOrder(reference, 'Failed', { message: data.gateway_response }); } catch (error) { console.error('Could not mark order failed', reference, error.message); }
    return sendJson(res, 200, { ok: true, reference, state, message: friendlyFailure(data) });
  }

  return sendJson(res, 200, { ok: true, reference, state });
}

