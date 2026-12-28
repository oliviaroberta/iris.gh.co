import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { MAX_QUANTITY_PER_LINE } from '../data/catalog';
import { lineId, resolveLine } from '../data/catalogModel';
import { useCatalog } from '../hooks/useCatalog';

export const CartContext = createContext(null);
const storageKey = 'iris-cart-v2';
const legacyKey = 'iris-cart-v1';
const clampQuantity = (value) => Math.min(MAX_QUANTITY_PER_LINE, Math.max(1, Number.parseInt(value, 10) || 1));

// The bag stores only what the customer chose; prices and photos always come from the live catalog.
function readLines() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(storageKey) || 'null');
    if (Array.isArray(stored)) return stored.filter((line) => line && typeof line.slug === 'string');
    window.localStorage.removeItem(legacyKey); // v1 bags had no denim or print choice.
    return [];
  } catch { return []; }
}

export function CartProvider({ children }) {
  const catalog = useCatalog();
  const [lines, setLines] = useState(readLines);

  // Lines whose product, option or stock disappeared are kept out of the bag display and totals.
  const items = useMemo(() => lines.map((line) => {
    const resolved = resolveLine(catalog, line);
    if (!resolved.ok) return null;
    const { product } = resolved;
    return {
      ...product,
      lineId: resolved.id,
      line: resolved.line,
      type: resolved.type,
      size: resolved.size,
      quantity: resolved.type === 'ready' ? Math.min(resolved.quantity, resolved.available) : resolved.quantity,
      maxQuantity: resolved.type === 'ready' ? Math.min(MAX_QUANTITY_PER_LINE, resolved.available) : MAX_QUANTITY_PER_LINE,
      price: resolved.unitPrice,
      optionLabel: resolved.label,
      timing: resolved.timing,
      images: [resolved.image, ...product.images.filter((image) => image !== resolved.image)],
    };
  }).filter(Boolean), [lines, catalog]);

  // Adds a configured line: { type: 'preorder', denim, print, size } or { type: 'ready', piece, size }.
  const addItem = useCallback((product, configuration = {}) => {
    const candidate = { ...configuration, slug: product.slug, quantity: clampQuantity(configuration.quantity) };
    const resolved = resolveLine(catalog, candidate);
    if (!resolved.ok) return { ok: false, error: resolved.error };
    const id = resolved.id;
    let result = { ok: true };
    setLines((current) => {
      const existing = current.find((line) => lineId(line) === id);
      if (!existing) return [...current, resolved.line];
      const limit = resolved.type === 'ready' ? Math.min(MAX_QUANTITY_PER_LINE, resolved.available) : MAX_QUANTITY_PER_LINE;
      const nextQuantity = Math.min(limit, existing.quantity + resolved.quantity);
      if (nextQuantity === existing.quantity) result = { ok: false, error: 'You already have all the available pairs of this piece in your bag.' };
      return current.map((line) => lineId(line) === id ? { ...line, quantity: nextQuantity } : line);
    });
    return result;
  }, [catalog]);

  const removeItem = useCallback((id) => setLines((current) => current.filter((line) => lineId(line) !== id)), []);
  const updateQuantity = useCallback((id, quantity) => setLines((current) => current.map((line) => lineId(line) === id ? { ...line, quantity: clampQuantity(quantity) } : line)), []);
  const clearCart = useCallback(() => setLines([]), []);

  useEffect(() => {
    try { window.localStorage.setItem(storageKey, JSON.stringify(lines)); } catch { /* Keep session state. */ }
  }, [lines]);
  useEffect(() => {
    const sync = (event) => { if (event.key === storageKey) setLines(readLines()); };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const value = useMemo(() => ({
    items, addItem, removeItem, updateQuantity, clearCart,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    total: items.reduce((total, item) => total + item.price * item.quantity, 0),
  }), [items, addItem, removeItem, updateQuantity, clearCart]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
