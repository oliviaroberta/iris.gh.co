import { catalog, MAX_QUANTITY_PER_LINE } from '../../src/data/catalog.js';
import { deliveryAreas, findDiscount, mobileMoneyProviders, normaliseGhanaPhone } from '../../src/data/checkout.js';

const clean = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Builds the order from what the customer sent, but takes every price from the catalog.
// Returns { order } or { error, fields }.
export function buildOrder(input) {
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

  const merged = new Map();
  for (const raw of input.items) {
    const slug = clean(raw?.slug, 120);
    const size = clean(raw?.size, 10);
    const quantity = Number.parseInt(raw?.quantity, 10);
    const product = catalog[slug];
    if (!product) return { error: 'One of the pieces in your bag is no longer available.', code: 'UNKNOWN_PRODUCT' };
    if (!product.inStock) return { error: `${product.name} is sold out.`, code: 'OUT_OF_STOCK' };
    if (!product.sizes.includes(size)) return { error: `Size ${size || '?'} is not available for ${product.name}.`, code: 'INVALID_SIZE' };
    if (!Number.isInteger(quantity) || quantity < 1) return { error: 'Please check the quantities in your bag.' };
    const key = `${slug}::${size}`;
    const existing = merged.get(key);
    const nextQuantity = (existing?.quantity || 0) + quantity;
    if (nextQuantity > MAX_QUANTITY_PER_LINE) return { error: `You can order up to ${MAX_QUANTITY_PER_LINE} of each piece.` };
    merged.set(key, { slug, name: product.name, size, quantity: nextQuantity, unitPrice: product.price });
  }

  const items = [...merged.values()].map((item) => ({ ...item, lineTotal: item.unitPrice * item.quantity }));
  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);

  const requestedCode = clean(input.discountCode, 30);
  const discount = requestedCode ? findDiscount(requestedCode) : null;
  if (requestedCode && !discount) return { error: 'That discount code is not valid.', fields: ['discountCode'] };
  const discountAmount = discount ? Math.round(subtotal * discount.percent) / 100 : 0;

  const area = deliveryAreas.find((item) => item.id === details.deliveryArea);
  const deliveryFee = area.fee ?? 0;
  const total = Math.round((subtotal - discountAmount + deliveryFee) * 100) / 100;
  if (total <= 0) return { error: 'This order total is not valid.' };

  return {
    order: {
      customer: details,
      deliveryAreaLabel: area.label,
      deliveryFeeCollectedOnline: area.fee !== null,
      items,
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
  return items.map((item) => `${item.quantity} x ${item.name} (${item.size})`).join('; ');
}
