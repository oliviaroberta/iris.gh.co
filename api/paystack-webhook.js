// POST /api/paystack-webhook
// Paystack calls this when a payment succeeds, even if the customer closed the page.
// Set this URL in Paystack: Settings > API Keys & Webhooks > Webhook URL.

import { readRawBody, sendJson } from './_lib/http.js';
import { paystackRequest, verifiedPaymentProblem, verifyWebhookSignature } from './_lib/paystack.js';
import { fulfilPaidOrder } from './_lib/fulfil.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { ok: false });
  }

  let raw;
  try { raw = await readRawBody(req, { preferStream: true }); } catch { return sendJson(res, 400, { ok: false }); }

  if (!verifyWebhookSignature(raw, req.headers?.['x-paystack-signature'])) {
    return sendJson(res, 401, { ok: false });
  }

  let event;
  try { event = JSON.parse(raw); } catch { return sendJson(res, 400, { ok: false }); }

  if (event?.event === 'charge.success' && typeof event.data?.reference === 'string') {
    const reference = event.data.reference;
    try {
      // Double-check with Paystack rather than trusting the event body alone.
      const verified = await paystackRequest(`/transaction/verify/${encodeURIComponent(reference)}`);
      const data = verified.body?.data;
      if (data?.status === 'success' && !verifiedPaymentProblem(data)) {
        const results = await fulfilPaidOrder(reference, data);
        if (results.order?.error) throw new Error(results.order.error);
      } else {
        console.error('Webhook payment did not verify', reference, data?.status, data?.amount);
      }
    } catch (error) {
      // Paystack retries webhooks that do not get a 200, so ask for a retry.
      console.error('Webhook processing failed', reference, error.message);
      return sendJson(res, 500, { ok: false });
    }
  }

  return sendJson(res, 200, { ok: true });
}
