// Reduces ready-to-wear stock in Sanity after a payment is confirmed.
// Runs at most once per order: the first mutation creates a private marker document
// "stockclaim.<reference>", so if the status check and the webhook both fire, the second
// transaction fails on that create and nothing is reduced twice.

import { SANITY_API_VERSION } from '../../src/data/catalogModel.js';
import { resetCatalogCache, sanityConfig } from './catalog.js';

const TIMEOUT_MS = 10_000;

export async function reduceStockForOrder(reference, readyItems) {
  if (!Array.isArray(readyItems) || !readyItems.length) return { skipped: 'no ready items' };
  const config = sanityConfig();
  if (!config) return { skipped: 'Sanity not configured' };
  if (!config.token) {
    console.error('SANITY_WRITE_TOKEN missing: stock was not reduced for', reference);
    return { skipped: 'no write token' };
  }

  const patches = [];
  for (const entry of readyItems) {
    const [productId, piece, stockKey, quantity] = Array.isArray(entry) ? entry : [];
    const amount = Number.parseInt(quantity, 10);
    if (typeof productId !== 'string' || typeof piece !== 'string' || typeof stockKey !== 'string' || !(amount > 0)) continue;
    if (![productId, piece, stockKey].every((value) => /^[A-Za-z0-9._-]+$/.test(value))) continue;
    patches.push({ patch: { id: productId, dec: { [`readyPieces[_key=="${piece}"].stock[_key=="${stockKey}"].quantity`]: amount } } });
  }
  if (!patches.length) return { skipped: 'nothing to reduce' };

  const mutations = [
    { create: { _id: `stockclaim.${reference}`, _type: 'stockClaim', reference, claimedAt: new Date().toISOString() } },
    ...patches,
  ];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`https://${config.projectId}.api.sanity.io/v${SANITY_API_VERSION}/data/mutate/${config.dataset}?returnIds=false&visibility=sync`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ mutations }),
      signal: controller.signal,
    });
    const body = await response.json().catch(() => null);
    if (response.status === 409) return { alreadyDone: true };
    if (!response.ok) throw new Error(`Sanity ${response.status}: ${body?.error?.description || body?.message || 'mutation failed'}`);
    resetCatalogCache();
    return { reduced: patches.length };
  } finally {
    clearTimeout(timeout);
  }
}
