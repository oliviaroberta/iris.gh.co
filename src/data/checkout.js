// Checkout rules shared by the checkout page and the payment server.
// The server always recalculates totals from these, so changing a value here
// changes what customers are actually charged.

// Delivery: fees are not charged online yet. The rider collects them on delivery.
// To charge delivery online later, set a fee (in cedis) on each area.
export const deliveryAreas = [
  { id: 'accra', label: 'Greater Accra (incl. Tema)', fee: null },
  { id: 'outside-accra', label: 'Outside Greater Accra', fee: null },
];

export const DELIVERY_NOTE = 'Delivery is arranged after payment. The delivery fee is paid to the rider when your order arrives.';

// Discount codes. percent applies to the items subtotal.
// Note: "first order only" is not enforced yet; that needs order history (Airtable).
export const discountCodes = {
  WELCOME10: { percent: 10, label: '10% off your first order' },
};

export const mobileMoneyProviders = [
  { id: 'mtn', label: 'MTN MoMo' },
  { id: 'vod', label: 'Telecel Cash' },
  { id: 'atl', label: 'AirtelTigo Money' },
];

export function findDiscount(code) {
  const key = String(code || '').trim().toUpperCase();
  return key && discountCodes[key] ? { code: key, ...discountCodes[key] } : null;
}

// Ghana mobile numbers: 0XXXXXXXXX, 233XXXXXXXXX or +233XXXXXXXXX -> 0XXXXXXXXX
export function normaliseGhanaPhone(value) {
  const digits = String(value || '').replace(/[^\d+]/g, '');
  let local = digits;
  if (local.startsWith('+233')) local = `0${local.slice(4)}`;
  else if (local.startsWith('233')) local = `0${local.slice(3)}`;
  return /^0[25]\d{8}$/.test(local) ? local : null;
}

// Cedis -> pesewas, rounded to the nearest pesewa.
export const toPesewas = (cedis) => Math.round(cedis * 100);
