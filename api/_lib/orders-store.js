// Saves orders to Airtable. Until AIRTABLE_TOKEN and AIRTABLE_BASE_ID are set this is a no-op,
// so checkout still works; Paystack's dashboard remains the record of payments.
//
// Expected Airtable table (default name "Orders"), with these fields:
//   Reference (single line text, primary)   Status (single select: Awaiting payment, Paid, Failed, …)   Order type
//   Customer name   Email   Phone   Delivery area   Address   GPS address   Notes
//   Items (long text)   Subtotal (number)   Discount code   Discount (number)   Total (number)
//   MoMo number   MoMo network   Paid at (date/time)   Payment message

import { summariseItems } from './order.js';

const TIMEOUT_MS = 10_000;

function config() {
  const token = process.env.AIRTABLE_TOKEN?.trim();
  const baseId = process.env.AIRTABLE_BASE_ID?.trim();
  const table = process.env.AIRTABLE_ORDERS_TABLE?.trim() || 'Orders';
  return token && baseId ? { token, baseId, table } : null;
}

export const isOrderStoreConfigured = () => Boolean(config());

async function airtable(path, { method = 'GET', body } = {}) {
  const cfg = config();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`https://api.airtable.com/v0/${cfg.baseId}/${encodeURIComponent(cfg.table)}${path}`, {
      method,
      headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const json = await response.json().catch(() => null);
    if (!response.ok) throw new Error(`Airtable ${response.status}: ${json?.error?.message || json?.error?.type || 'request failed'}`);
    return json;
  } finally {
    clearTimeout(timeout);
  }
}

export async function saveNewOrder(reference, order) {
  if (!config()) return { skipped: true };
  return airtable('', {
    method: 'POST',
    body: {
      typecast: true,
      records: [{
        fields: {
          Reference: reference,
          Status: 'Awaiting payment',
          'Order type': order.orderType,
          'Customer name': order.customer.fullName,
          Email: order.customer.email,
          Phone: order.customer.phone,
          'Delivery area': order.deliveryAreaLabel,
          Address: order.customer.address,
          'GPS address': order.customer.gpsAddress,
          Notes: order.customer.notes,
          Items: summariseItems(order.items),
          Subtotal: order.subtotal,
          'Discount code': order.discountCode,
          Discount: order.discountAmount,
          Total: order.total,
          'MoMo number': order.payment.phone,
          'MoMo network': order.payment.providerLabel,
        },
      }],
    },
  });
}

// Safe to call more than once for the same reference (status check and webhook may both fire).
export async function markOrder(reference, status, extra = {}) {
  if (!config()) return { skipped: true };
  const formula = encodeURIComponent(`{Reference}='${reference.replace(/'/g, '')}'`);
  const found = await airtable(`?maxRecords=1&filterByFormula=${formula}`);
  const record = found?.records?.[0];
  if (!record) return { notFound: true };
  if (record.fields?.Status === 'Paid') return { alreadyPaid: true };
  const fields = { Status: status };
  if (status === 'Paid') fields['Paid at'] = extra.paidAt || new Date().toISOString();
  if (extra.message) fields['Payment message'] = extra.message.slice(0, 500);
  return airtable(`/${record.id}`, { method: 'PATCH', body: { typecast: true, fields } });
}
