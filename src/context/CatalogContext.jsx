import { createContext, useEffect, useMemo, useState } from 'react';
import { normaliseCatalog } from '../data/catalogModel';
import { builtInCatalog, resolveLocalImage } from '../data/products';
import { fetchCatalogFromSanity, isSanityConfigured } from '../lib/sanity';

export const CatalogContext = createContext(null);
const cacheKey = 'iris-catalog-cache-v1';

function readCache() {
  if (!isSanityConfigured) return null;
  try {
    const raw = JSON.parse(window.localStorage.getItem(cacheKey) || 'null');
    const catalog = raw && normaliseCatalog(raw, resolveLocalImage);
    return catalog?.products.length ? catalog : null;
  } catch { return null; }
}

// Starts with the last catalog we saw (or the built-in one) so pages render instantly,
// then swaps in fresh data from Sanity.
export function CatalogProvider({ children }) {
  const [catalog, setCatalog] = useState(() => readCache() || builtInCatalog);
  const [status, setStatus] = useState(isSanityConfigured ? 'loading' : 'built-in');

  useEffect(() => {
    if (!isSanityConfigured) return undefined;
    const controller = new AbortController();
    fetchCatalogFromSanity({ signal: controller.signal })
      .then((raw) => {
        const next = normaliseCatalog(raw, resolveLocalImage);
        if (!next.products.length) { setStatus('empty'); return; }
        setCatalog(next);
        setStatus('live');
        try { window.localStorage.setItem(cacheKey, JSON.stringify(raw)); } catch { /* cache is optional */ }
      })
      .catch((error) => { if (error.name !== 'AbortError') setStatus('error'); });
    return () => controller.abort();
  }, []);

  const value = useMemo(() => ({ ...catalog, status }), [catalog, status]);
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}
