import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Heart, ShoppingBag, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useWishlist } from '../../hooks/useWishlist';

export default function WishlistButton({ product, direct = false }) {
  const { isWishlisted, addToWishlist, removeFromWishlist } = useWishlist();
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const triggerRef = useRef(null);
  const modalRef = useRef(null);
  const isSaved = isWishlisted(product.slug);
  const label = `${isSaved ? 'Remove' : 'Add'} ${product.name} ${isSaved ? 'from' : 'to'} wishlist`;

  const handleClick = () => {
    if (isSaved) removeFromWishlist(product.slug);
    else if (direct) addToWishlist(product.slug);
    else setQuickViewOpen(true);
  };
  const close = () => setQuickViewOpen(false);

  useEffect(() => {
    if (!quickViewOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    modalRef.current?.querySelector('button')?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') { close(); return; }
      if (event.key !== 'Tab') return;
      const focusable = [...modalRef.current.querySelectorAll('button:not([disabled]), a[href]')];
      const first = focusable[0]; const last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', onKeyDown); triggerRef.current?.focus(); };
  }, [quickViewOpen]);

  return <>
    <button ref={triggerRef} className={`wishlist-toggle${isSaved ? ' wishlist-toggle--active' : ''}`} type="button" aria-label={label} aria-pressed={isSaved} title={label} onClick={handleClick}>
      <Heart aria-hidden="true" fill={isSaved ? 'currentColor' : 'none'} />
    </button>
    {quickViewOpen && createPortal(
      <div className="wishlist-quick-view" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
        <div ref={modalRef} className="wishlist-quick-view__dialog" role="dialog" aria-modal="true" aria-labelledby={`quick-view-${product.id}`}>
          <button className="wishlist-quick-view__close" type="button" onClick={close} aria-label="Close quick view"><X aria-hidden="true" /></button>
          <img src={product.images[0]} alt={product.name} />
          <div className="wishlist-quick-view__copy">
            <h2 id={`quick-view-${product.id}`}>{product.name}</h2>
            <p className="wishlist-quick-view__availability">{product.inStock ? 'Available' : 'Unavailable'}</p>
            <p>{product.description}</p>
            <div className="wishlist-quick-view__actions">
              <button type="button" onClick={() => { addToWishlist(product.slug); close(); }}><Heart aria-hidden="true" size={18} /> Add to wishlist</button>
              <Link to={`/shop/${product.slug}`} onClick={close}><ShoppingBag aria-hidden="true" size={18} /> Add to bag</Link>
            </div>
            <Link className="wishlist-quick-view__details" to={`/shop/${product.slug}`} onClick={close}>View Full Details →</Link>
          </div>
        </div>
      </div>, document.body,
    )}
  </>;
}
