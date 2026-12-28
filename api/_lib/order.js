import { describeResolvedLine, resolveLine } from '../../src/data/catalogModel.js';
import { deliveryAreas, findDiscount, mobileMoneyProviders, normaliseGhanaPhone } from '../../src/data/checkout.js';

const clean = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Builds the order from what the customer chose, taking every price and stock level from the catalog.
// Returns { order } or { error, fields, code }.
export function buildOrder(input, catalog) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { error: 'A valid request body is required.' };
  }

  // Honeypot: real customers never fill this.
  if (clean(input.website, 200)) return { error: 'Unable to process this order.' };

  const customer = input.customer || {};
  const details = {
    fullName: clean(customer.fullName, 120),
    email: clean(customer.email, 254).toLowerCase(),
    phone: normaliseGhanaPhone(customer.phone),
    deliveryArea: clean(customer.deliveryArea, 40),
    address: clean(customer.address, 300),
    gpsAddress: clean(customer.gpsAddress, 20).toUpperCase(),
    notes: clean(customer.notes, 500),
  };

  const missing = [];
  if (details.fullName.length < 2) missing.push('fullName');
  if (!emailPattern.test(details.email)) missing.push('email');
  if (!details.phone) missing.push('phone');
  if (!deliveryAreas.some((area) => area.id === details.deliveryArea)) missing.push('deliveryArea');
  if (details.address.length < 5) missing.push('address');
  if (missing.length) return { error: 'Please check your delivery details.', fields: missing };

  const payment = input.payment || {};
  const momoPhone = normaliseGhanaPhone(payment.phone);
  const provider = mobileMoneyProviders.find((item) => item.id === payment.provider);
  if (!momoPhone || !provider) {
    return { error: 'Please enter a valid mobile money number and network.', fields: ['momo'] };
  }

  if (!Array.isArray(input.items) || !input.items.length) return { error: 'Your bag is empty.' };
  if (input.items.length > 20) return { error: 'Too many items in one order.' };

  // Merge repeated lines, then check each one (including total ready stock per size).
  const merged = new Map();
  for (const raw of input.items) {
    const first = resolveLine(catalog, raw);
    if (!first.ok) return { error: first.error, code: first.code };
    const existing = merged.get(first.id);
    const quantity = (existing?.quantity || 0) + first.quantity;
    const resolved = existing ? resolveLine(catalog, { ...first.line, quantity }) : first;
    if (!resolved.ok) return { error: resolved.error, code: resolved.code };
    merged.set(first.id, resolved);
  }
  for (const resolved of merged.values()) {
    if (resolved.type === 'ready' && resolved.quantity > resolved.available) {
      return { error: `Only ${resolved.available} of ${resolved.product.name} (${resolved.label}) left in size ${resolved.size}.`, code: 'NOT_ENOUGH_STOCK' };
    }
  }

  const items = [...merged.values()].map((resolved) => ({
    type: resolved.type,
    slug: resolved.product.slug,
    productId: resolved.product.id,
    name: resolved.product.name,
    label: resolved.label,
    size: resolved.size,
    quantity: resolved.quantity,
    unitPrice: resolved.unitPrice,
    lineTotal: resolved.unitPrice * resolved.quantity,
    piece: resolved.type === 'ready' ? resolved.piece.key : undefined,
    stockKey: resolved.type === 'ready' ? resolved.piece.stockKeys?.[resolved.size] : undefined,
    description: describeResolvedLine(resolved),
  }));
  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);

  const requestedCode = clean(input.discountCode, 30);
  const discount = requestedCode ? findDiscount(requestedCode) : null;
  if (requestedCode && !discount) return { error: 'That discount code is not valid.', fields: ['discountCode'] };
  const discountAmount = discount ? Math.round(subtotal * discount.percent) / 100 : 0;

  const area = deliveryAreas.find((item) => item.id === details.deliveryArea);
  const deliveryFee = area.fee ?? 0;
  const total = Math.round((subtotal - discountAmount + deliveryFee) * 100) / 100;
  if (total <= 0) return { error: 'This order total is not valid.' };

  const types = new Set(items.map((item) => item.type));
  const orderType = types.size > 1 ? 'Mixed' : types.has('ready') ? 'Ready to wear' : 'Pre-order';

  return {
    order: {
      customer: details,
      deliveryAreaLabel: area.label,
      deliveryFeeCollectedOnline: area.fee !== null,
      items,
      orderType,
      subtotal,
      discountCode: discount?.code || '',
      discountAmount,
      deliveryFee,
      total,
      payment: { phone: momoPhone, provider: provider.id, providerLabel: provider.label },
    },
  };
}

export function createReference() {
  const time = Date.now().toString(36).toUpperCase();
  const random = Array.from(crypto.getRandomValues(new Uint8Array(4)), (byte) => byte.toString(36).padStart(2, '0')).join('').toUpperCase();
  return `IRIS-${time}-${random}`;
}

export function summariseItems(items) {
  return items.map((item) => item.description).join('\n');
}

// Compact list of ready-to-wear items, stored with the payment so stock can be reduced once it is paid.
export function readyItemsForMetadata(items) {
  return items.filter((item) => item.type === 'ready' && item.stockKey)
    .map((item) => [item.productId, item.piece, item.stockKey, item.quantity]);
}
