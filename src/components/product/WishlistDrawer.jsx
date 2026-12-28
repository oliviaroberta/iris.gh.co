import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCatalog } from '../../hooks/useCatalog';
import { useWishlist } from '../../hooks/useWishlist';

const pageSize = 4;

export default function WishlistDrawer({ open, onClose, triggerRef }) {
  const { products } = useCatalog();
  const { productSlugs, removeFromWishlist } = useWishlist();
  const [page, setPage] = useState(1);
  const panelRef = useRef(null);
  const savedProducts = productSlugs.map((slug) => products.find((product) => product.slug === slug)).filter(Boolean);
  const pages = Math.max(1, Math.ceil(savedProducts.length / pageSize));
  const visible = savedProducts.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => { if (page > pages) setPage(pages); }, [page, pages]);
  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.querySelector('button')?.focus();
    const keydown = (event) => {
      if (event.key === 'Escape') { onClose(); return; }
      if (event.key !== 'Tab') return;
      const focusable = [...panelRef.current.querySelectorAll('button:not([disabled]), a[href]')];
      const first = focusable[0]; const last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    window.addEventListener('keydown', keydown);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', keydown); triggerRef.current?.focus(); };
  }, [open, onClose, triggerRef]);
  if (!open) return null;

  return createPortal(<div className="wishlist-drawer" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <aside ref={panelRef} className="wishlist-drawer__panel" role="dialog" aria-modal="true" aria-labelledby="wishlist-drawer-title">
      <div className="wishlist-drawer__header"><h2 id="wishlist-drawer-title">Your Wishlist</h2><button type="button" onClick={onClose} aria-label="Close wishlist"><X aria-hidden="true" /></button></div>
      {visible.length ? <div className="wishlist-drawer__items">{visible.map((product) => <article key={product.slug}>
        <Link to={`/shop/${product.slug}`} onClick={onClose}><img src={product.images[0]} alt="" /></Link>
        <div><h3><Link to={`/shop/${product.slug}`} onClick={onClose}>{product.name}</Link></h3><Link className="wishlist-drawer__details" to={`/shop/${product.slug}`} onClick={onClose}>View details</Link></div>
        <button type="button" onClick={() => removeFromWishlist(product.slug)}>Remove</button>
      </article>)}</div> : <div className="wishlist-drawer__empty"><p>No saved pieces yet.</p><Link to="/shop" onClick={onClose}>Explore the collection</Link></div>}
      {pages > 1 && <div className="wishlist-drawer__pagination"><button type="button" onClick={() => setPage((value) => value - 1)} disabled={page === 1} aria-label="Previous wishlist page"><ChevronLeft /></button><span>{page} / {pages}</span><button type="button" onClick={() => setPage((value) => value + 1)} disabled={page === pages} aria-label="Next wishlist page"><ChevronRight /></button></div>}
    </aside>
  </div>, document.body);
}
