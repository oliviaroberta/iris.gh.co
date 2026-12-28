// Everything that happens once Paystack confirms a payment. Safe to call more than once.
import { markOrder } from './orders-store.js';
import { reduceStockForOrder } from './stock.js';

function readyItemsFrom(data) {
  const raw = data?.metadata?.ready_items;
  if (Array.isArray(raw)) return raw;
  try { return JSON.parse(raw || '[]'); } catch { return []; }
}

export async function fulfilPaidOrder(reference, data) {
  const results = {};
  try {
    results.stock = await reduceStockForOrder(reference, readyItemsFrom(data));
  } catch (error) {
    console.error('Could not reduce stock', reference, error.message);
    results.stock = { error: error.message };
  }
  try {
    const note = results.stock?.error || results.stock?.skipped === 'no write token' ? ' · CHECK STOCK: not updated automatically' : '';
    results.order = await markOrder(reference, 'Paid', { paidAt: data?.paid_at, message: `${data?.gateway_response || 'Paid'}${note}` });
  } catch (error) {
    console.error('Could not mark order paid', reference, error.message);
    results.order = { error: error.message };
  }
  return results;
}
