import { CATALOG_QUERY, SANITY_API_VERSION } from '../data/catalogModel';

// Public, read-only access to published content. No token: the dataset is public.
const projectId = import.meta.env.VITE_SANITY_PROJECT_ID;
const dataset = import.meta.env.VITE_SANITY_DATASET || 'production';

export const isSanityConfigured = Boolean(projectId);

export async function fetchCatalogFromSanity({ signal } = {}) {
  if (!projectId) return null;
  const url = `https://${projectId}.apicdn.sanity.io/v${SANITY_API_VERSION}/data/query/${dataset}?query=${encodeURIComponent(CATALOG_QUERY)}&perspective=published`;
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Sanity ${response.status}`);
  const body = await response.json();
  return body.result;
}
