// POST /api/checkout/charge
// Checks the bag against the catalog, then asks Paystack to send a mobile money
// prompt to the customer's phone. The customer approves it by entering their PIN.

import { toPesewas } from '../../src/data/checkout.js';
import { isAllowedOrigin, methodNotAllowed, readJsonBody, sendJson } from '../_lib/http.js';
import { buildOrder, createReference, readyItemsForMetadata, summariseItems } from '../_lib/order.js';
import { CatalogUnavailableError, loadCatalog } from '../_lib/catalog.js';
import { friendlyFailure, mapPaystackStatus, paystackRequest, PaystackConfigError } from '../_lib/paystack.js';
import { markOrder, saveNewOrder } from '../_lib/orders-store.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
  if (!isAllowedOrigin(req)) return sendJson(res, 403, { ok: false, error: 'Origin not allowed.' });

  let input;
  try {
    input = await readJsonBody(req);
  } catch (error) {
    const tooLarge = error.message === 'BODY_TOO_LARGE';
    return sendJson(res, tooLarge ? 413 : 400, { ok: false, error: tooLarge ? 'Request is too large.' : 'A valid request body is required.' });
  }

  let catalog;
  try {
    catalog = await loadCatalog({ fresh: true });
  } catch (error) {
    if (!(error instanceof CatalogUnavailableError)) throw error;
    console.error('Catalog unavailable at checkout', error.message);
    return sendJson(res, 503, { ok: false, code: 'CATALOG_UNAVAILABLE', error: 'We could not check prices and stock just now. Nothing has been charged. Please try again in a minute.' });
  }

  const built = buildOrder(input, catalog);
  if (built.error) return sendJson(res, 400, { ok: false, ...built });
  const { order } = built;
  const reference = createReference();
  const amount = toPesewas(order.total);

  // Record the order before charging, so a payment can never arrive for an order we have no record of.
  try {
    await saveNewOrder(reference, order);
  } catch (error) {
    console.error('Could not save order before charging', reference, error.message);
    return sendJson(res, 502, { ok: false, code: 'ORDER_NOT_SAVED', error: 'We could not start your order. Nothing has been charged. Please try again.' });
  }

  let result;
  try {
    result = await paystackRequest('/charge', {
      method: 'POST',
      body: {
        email: order.customer.email,
        amount,
        currency: 'GHS',
        reference,
        mobile_money: { phone: order.payment.phone, provider: order.payment.provider },
        metadata: {
          total_pesewas: amount,
          customer_name: order.customer.fullName,
          customer_phone: order.customer.phone,
          items: summariseItems(order.items).slice(0, 900),
          order_type: order.orderType,
          ready_items: JSON.stringify(readyItemsForMetadata(order.items)),
          discount_code: order.discountCode,
          delivery_area: order.deliveryAreaLabel,
        },
      },
    });
  } catch (error) {
    if (error instanceof PaystackConfigError) {
      await markFailed(reference, 'Payments not switched on (PAYSTACK_SECRET_KEY missing)');
      return sendJson(res, 503, { ok: false, code: 'PAYMENTS_NOT_CONFIGURED', error: 'Online payment is not switched on yet. Please contact us to order.' });
    }
    // Timed out or network error: the prompt may or may not have been sent. Let the client poll.
    console.error('Paystack charge request failed', reference, error.message);
    return sendJson(res, 202, { ok: true, reference, state: 'pending', uncertain: true, total: order.total, message: 'Check your phone for a payment prompt.' });
  }

  const data = result.body?.data;
  if (!result.body?.status || !data) {
    const message = result.body?.message || 'Paystack could not start this payment.';
    console.warn('Paystack rejected charge', reference, result.httpStatus, message);
    await markFailed(reference, `Paystack refused: ${message}`);
    return sendJson(res, 400, { ok: false, reference, code: 'CHARGE_REJECTED', error: message });
  }

  const state = mapPaystackStatus(data.status);
  if (state === 'failed') await markFailed(reference, data.gateway_response || data.message || 'Declined');
  return sendJson(res, 200, {
    ok: true,
    reference,
    state,
    total: order.total,
    message: state === 'failed' ? friendlyFailure(data) : (data.display_text || 'Check your phone and enter your mobile money PIN to approve the payment.'),
  });
}

// A refused or declined attempt should not sit in Airtable as "Awaiting payment".
async function markFailed(reference, message) {
  try { await markOrder(reference, 'Failed', { message }); } catch (error) { console.error('Could not mark order failed', reference, error.message); }
}
