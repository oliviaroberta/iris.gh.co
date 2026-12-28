// Loads the catalog the payment server trusts.
// With SANITY_PROJECT_ID set, prices and stock come fresh from Sanity (not the CDN, so stock is current).
// Without it, the built-in catalog in src/data/catalog.js is used.

import { fallbackCatalog } from '../../src/data/catalog.js';
import { CATALOG_QUERY, normaliseCatalog, SANITY_API_VERSION } from '../../src/data/catalogModel.js';

const CACHE_MS = 15_000;
const TIMEOUT_MS = 8_000;
let cached = null;

export class CatalogUnavailableError extends Error {}

export function sanityConfig() {
  const projectId = (process.env.SANITY_PROJECT_ID || process.env.VITE_SANITY_PROJECT_ID || '').trim();
  const dataset = (process.env.SANITY_DATASET || process.env.VITE_SANITY_DATASET || 'production').trim();
  return projectId ? { projectId, dataset, token: process.env.SANITY_WRITE_TOKEN?.trim() || '' } : null;
}

export async function loadCatalog({ fresh = false } = {}) {
  const config = sanityConfig();
  if (!config) return normaliseCatalog(fallbackCatalog, (key) => key);
  if (!fresh && cached && Date.now() - cached.at < CACHE_MS) return cached.catalog;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const url = `https://${config.projectId}.api.sanity.io/v${SANITY_API_VERSION}/data/query/${config.dataset}?query=${encodeURIComponent(CATALOG_QUERY)}&perspective=published`;
    const response = await fetch(url, { signal: controller.signal });
    const body = await response.json().catch(() => null);
    if (!response.ok || !body?.result) throw new Error(`Sanity ${response.status}`);
    const catalog = normaliseCatalog(body.result, (key) => key);
    cached = { at: Date.now(), catalog };
    return catalog;
  } catch (error) {
    // Never fall back to built-in prices once Sanity is the source of truth.
    throw new CatalogUnavailableError(error.message);
  } finally {
    clearTimeout(timeout);
  }
}

export function resetCatalogCache() { cached = null; }
