import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import Container from '../../components/common/Container';
import BackButton from '../../components/common/BackButton';
import SectionHeading from '../../components/common/SectionHeading';
import { useCart } from '../../hooks/useCart';
import { formatCurrency } from '../../utils/formatCurrency';

const pageSize = 5;

export default function CartPage() {
  const { items, total, updateQuantity, removeItem } = useCart();
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const visible = items.slice((page - 1) * pageSize, page * pageSize);
  useEffect(() => { if (page > pages) setPage(pages); }, [page, pages]);

  return <section className="page-section cart-page"><Container>
    <div className="page-back page-back--inline"><BackButton fallback="/shop" /></div>
    <SectionHeading eyebrow="Shopping Bag" title="Your selection." description={items.length ? 'Review your pieces, options and sizes.' : 'Your bag is currently empty.'} />
    {visible.length ? <div className="cart-list">
      {visible.map((item) => <article key={item.lineId}>
        <Link to={`/shop/${item.slug}`}><img src={item.images[0]} alt="" /></Link>
        <div className="cart-list__details"><h2><Link to={`/shop/${item.slug}`}>{item.name}</Link></h2><p className="cart-list__option">{item.optionLabel}</p><p>Size: {item.size}</p><p className={`cart-list__timing${item.type === 'ready' ? ' is-ready' : ''}`}>{item.type === 'ready' ? 'Ready to wear' : 'Pre-order'} · {item.timing}</p><p>{formatCurrency(item.price * item.quantity)}</p><button type="button" onClick={() => removeItem(item.lineId)}>Remove</button></div>
        <div className="cart-list__quantity"><span>Quantity</span><div><button type="button" onClick={() => updateQuantity(item.lineId, item.quantity - 1)} disabled={item.quantity === 1} aria-label={`Decrease ${item.name} quantity`}><Minus /></button><output>{item.quantity}</output><button type="button" onClick={() => updateQuantity(item.lineId, item.quantity + 1)} disabled={item.quantity >= item.maxQuantity} aria-label={`Increase ${item.name} quantity`}><Plus /></button></div></div>
      </article>)}
      {pages > 1 && <div className="cart-pagination"><button type="button" disabled={page === 1} onClick={() => setPage((value) => value - 1)} aria-label="Previous bag page"><ChevronLeft /></button><span>{page} / {pages}</span><button type="button" disabled={page === pages} onClick={() => setPage((value) => value + 1)} aria-label="Next bag page"><ChevronRight /></button></div>}
      <div className="cart-list__subtotal"><span>Subtotal</span><strong>{formatCurrency(total)}</strong></div>
      <div className="cart-list__actions"><Link to="/shop">Continue shopping</Link><Link className="cart-list__checkout" to="/checkout">Checkout</Link></div>
    </div> : <div className="cart-empty"><Link to="/shop">Explore the collection</Link></div>}
  </Container></section>;
}
