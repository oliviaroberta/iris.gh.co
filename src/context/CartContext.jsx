import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { products } from '../data/products';

export const CartContext = createContext(null);
const storageKey = 'iris-cart-v1';
const maxQuantity = 10;

function readItems() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(storageKey) || '[]');
    if (!Array.isArray(stored)) return [];
    return stored.map((saved) => {
      const product = products.find((item) => item.slug === saved.slug);
      if (!product || !product.sizes?.includes(saved.size)) return null;
      return { ...product, lineId: `${product.slug}::${saved.size}`, size: saved.size, quantity: Math.min(maxQuantity, Math.max(1, Number(saved.quantity) || 1)) };
    }).filter(Boolean);
  } catch { return []; }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readItems);
  const addItem = useCallback((product, configuration = {}) => {
    const size = configuration.size;
    const quantity = Math.min(maxQuantity, Math.max(1, Number(configuration.quantity) || 1));
    if (!product.inStock) return { ok: false, error: 'This piece is currently unavailable.' };
    if (!size || !product.sizes?.includes(size)) return { ok: false, error: 'Please select an available size.' };
    const lineId = `${product.slug}::${size}`;
    setItems((current) => {
      const existing = current.find((item) => item.lineId === lineId);
      if (!existing) return [...current, { ...product, lineId, size, quantity }];
      return current.map((item) => item.lineId === lineId ? { ...item, quantity: Math.min(maxQuantity, item.quantity + quantity) } : item);
    });
    return { ok: true };
  }, []);
  const removeItem = useCallback((lineId) => setItems((current) => current.filter((item) => item.lineId !== lineId)), []);
  const updateQuantity = useCallback((lineId, quantity) => setItems((current) => current.map((item) => item.lineId === lineId ? { ...item, quantity: Math.min(maxQuantity, Math.max(1, Number(quantity) || 1)) } : item)), []);
  const clearCart = useCallback(() => setItems([]), []);

  useEffect(() => {
    try { window.localStorage.setItem(storageKey, JSON.stringify(items.map(({ slug, size, quantity }) => ({ slug, size, quantity })))); } catch { /* Keep session state. */ }
  }, [items]);
  useEffect(() => {
    const sync = (event) => { if (event.key === storageKey) setItems(readItems()); };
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
