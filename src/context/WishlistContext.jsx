import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { products } from '../data/products';

export const WishlistContext = createContext(null);
const storageKey = 'iris-wishlist-v1';
const legacyKey = 'iris-wishlist';

function readSavedSlugs() {
  try {
    const stored = window.localStorage.getItem(storageKey) || window.localStorage.getItem(legacyKey) || '[]';
    const values = JSON.parse(stored);
    return Array.isArray(values) ? [...new Set(values.filter((value) => typeof value === 'string').map((value) => products.find((product) => product.id === value)?.slug || value))] : [];
  } catch { return []; }
}

export function WishlistProvider({ children }) {
  const [productSlugs, setProductSlugs] = useState(readSavedSlugs);
  const addToWishlist = useCallback((slug) => setProductSlugs((current) => current.includes(slug) ? current : [...current, slug]), []);
  const removeFromWishlist = useCallback((slug) => setProductSlugs((current) => current.filter((savedSlug) => savedSlug !== slug)), []);
  const toggleWishlist = useCallback((slug) => setProductSlugs((current) => current.includes(slug) ? current.filter((savedSlug) => savedSlug !== slug) : [...current, slug]), []);

  useEffect(() => {
    try { window.localStorage.setItem(storageKey, JSON.stringify(productSlugs)); window.localStorage.removeItem(legacyKey); } catch { /* Keep session state. */ }
  }, [productSlugs]);
  useEffect(() => {
    const sync = (event) => { if (event.key === storageKey) setProductSlugs(readSavedSlugs()); };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const value = useMemo(() => ({
    productSlugs, count: productSlugs.length, addToWishlist, removeFromWishlist, toggleWishlist,
    isWishlisted: (slug) => productSlugs.includes(slug),
  }), [productSlugs, addToWishlist, removeFromWishlist, toggleWishlist]);
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}
