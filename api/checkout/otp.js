// POST /api/checkout/otp  { reference, otp }
// Some networks text the customer a one-time code before sending the PIN prompt.

import { isAllowedOrigin, isValidReference, methodNotAllowed, readJsonBody, sendJson } from '../_lib/http.js';
import { friendlyFailure, mapPaystackStatus, paystackRequest, PaystackConfigError } from '../_lib/paystack.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
  if (!isAllowedOrigin(req)) return sendJson(res, 403, { ok: false, error: 'Origin not allowed.' });

  let input;
  try { input = await readJsonBody(req); } catch { return sendJson(res, 400, { ok: false, error: 'A valid request body is required.' }); }

  const reference = input?.reference;
  const otp = String(input?.otp || '').replace(/\s/g, '');
  if (!isValidReference(reference)) return sendJson(res, 400, { ok: false, error: 'Unknown payment.' });
  if (!/^\d{4,8}$/.test(otp)) return sendJson(res, 400, { ok: false, error: 'Please enter the code from the text message.', fields: ['otp'] });

  let result;
  try {
    result = await paystackRequest('/charge/submit_otp', { method: 'POST', body: { otp, reference } });
  } catch (error) {
    if (error instanceof PaystackConfigError) return sendJson(res, 503, { ok: false, error: 'Online payment is not switched on yet.' });
    return sendJson(res, 202, { ok: true, reference, state: 'pending', uncertain: true, message: 'Check your phone for a payment prompt.' });
  }

  const data = result.body?.data;
  if (!result.body?.status || !data) {
    return sendJson(res, 400, { ok: false, reference, error: result.body?.message || 'That code was not accepted.' });
  }
  const state = mapPaystackStatus(data.status);
  return sendJson(res, 200, {
    ok: true,
    reference,
    state,
    message: state === 'failed' ? friendlyFailure(data) : (data.display_text || 'Check your phone and enter your mobile money PIN.'),
  });
}
