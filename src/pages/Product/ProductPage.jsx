import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronDown, Minus, Plus, Scissors, Truck } from 'lucide-react';
import Container from '../../components/common/Container';
import ImagePlaceholder from '../../components/common/ImagePlaceholder';
import WishlistButton from '../../components/product/WishlistButton';
import { useCart } from '../../hooks/useCart';
import { useCatalog } from '../../hooks/useCatalog';
import { formatCurrency } from '../../utils/formatCurrency';
import './product-options.css';

const REFUND_NOTE = 'If your chosen fabric becomes unavailable, we’ll offer you another print or a full refund.';

export default function ProductPage() {
  const { productSlug } = useParams();
  const navigate = useNavigate();
  const { products, status } = useCatalog();
  const product = products.find((item) => item.slug === productSlug);
  const { addItem } = useCart();

  const readyPieces = useMemo(() => (product?.readyPieces || []).filter((piece) => piece.inStock), [product]);
  const canReady = readyPieces.length > 0;
  const canPreorder = Boolean(product?.canPreorder);
  const [mode, setMode] = useState(canReady ? 'ready' : 'preorder');
  const [pieceKey, setPieceKey] = useState(readyPieces[0]?.key || '');
  const [denim, setDenim] = useState('');
  const [print, setPrint] = useState('');
  const [size, setSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState({ text: '', tone: '' });
  const [selectedImage, setSelectedImage] = useState(0);
  const optionsRef = useRef(null);

  // Keep the selection valid when the catalog refreshes or the customer switches style.
  // Until the customer picks a mode, open on ready-to-wear whenever pairs are in stock.
  const modeChosen = useRef(false);
  useEffect(() => { modeChosen.current = false; }, [productSlug]);
  useEffect(() => {
    if (!modeChosen.current && canReady && mode !== 'ready') { setMode('ready'); return; }
    if (!canReady && mode === 'ready') setMode('preorder');
    if (!canPreorder && canReady && mode === 'preorder') setMode('ready');
    if (canReady && !readyPieces.some((piece) => piece.key === pieceKey)) setPieceKey(readyPieces[0].key);
  }, [canReady, canPreorder, mode, readyPieces, pieceKey]);
  useEffect(() => { setSelectedImage(0); setSize(''); setMessage({ text: '', tone: '' }); }, [productSlug, mode, pieceKey]);

  if (!product) {
    if (status === 'loading') return <section className="page-section"><Container><p>Loading…</p></Container></section>;
    return <section className="page-section"><Container><h1>Product not found</h1><Link to="/shop">Return to shop</Link></Container></section>;
  }

  const piece = mode === 'ready' ? readyPieces.find((item) => item.key === pieceKey) : null;
  const images = piece?.images?.length ? piece.images : product.images;
  const imageAlts = piece?.imageAlts?.length ? piece.imageAlts : product.imageAlts;
  const price = piece ? piece.price : product.price;
  const sizes = mode === 'ready' ? product.sizes.filter((option) => piece?.stock[option] !== undefined) : product.sizes;
  const leftInSize = piece && size ? piece.stock[size] || 0 : null;
  const maxQuantity = mode === 'ready' ? Math.max(1, Math.min(10, leftInSize || 1)) : 10;
  const selectedDenim = product.denimOptions.find((item) => item.id === denim);
  const selectedPrint = product.printOptions.find((item) => item.id === print);
  const available = mode === 'ready' ? canReady : canPreorder;

  const galleryViews = images.length > 1
    ? images.map((src, index) => ({ src, alt: imageAlts[index] || product.name, position: 'center top' }))
    : [{ src: images[0], alt: imageAlts[0] || product.name, position: 'center top' }, { src: images[0], alt: `${product.name} detail`, position: 'center bottom', detail: true }];
  const currentView = galleryViews[Math.min(selectedImage, galleryViews.length - 1)];

  const complain = (text) => { setMessage({ text, tone: 'error' }); optionsRef.current?.focus(); return false; };
  const addToBag = () => {
    if (mode === 'preorder') {
      if (!denim) return complain('Please choose a denim colour.');
      if (!print) return complain('Please choose an Ankara print.');
    }
    if (!size) return complain('Please choose your size.');
    const configuration = mode === 'ready'
      ? { type: 'ready', piece: pieceKey, size, quantity }
      : { type: 'preorder', denim, print, size, quantity };
    const result = addItem(product, configuration);
    if (!result.ok) return complain(result.error);
    const label = mode === 'ready' ? piece.label : `${selectedDenim.name} · ${selectedPrint.name}`;
    setMessage({ text: `${product.name} (${label}, size ${size}) was added to your bag.`, tone: 'success' });
    return true;
  };
  const buyNow = () => { if (addToBag()) navigate('/cart'); };

  return <div className="product-detail-page">
    <Container className="product-page">
      <div className="product-page__gallery">
        <div className="product-page__thumbnails" aria-label="Product images">{galleryViews.map((view, index) => <button type="button" className={`${selectedImage === index ? 'is-active' : ''}${view.detail ? ' is-detail' : ''}`} key={`${view.src}-${index}`} onClick={() => setSelectedImage(index)} aria-label={view.detail ? 'View product detail' : `View image ${index + 1}`}><img src={view.src} alt="" style={{ objectPosition: view.position }} /></button>)}</div>
        <div className={`product-page__media${currentView?.detail ? ' is-detail' : ''}`}>
          {currentView?.src ? <img src={currentView.src} alt={currentView.alt} style={{ objectPosition: currentView.position }} /> : <ImagePlaceholder label="Product photography coming soon" alt={`${product.name} placeholder`} />}
          <WishlistButton product={product} direct />
        </div>
        {mode === 'preorder' && product.photoNote && <p className="product-options__photo-note">{product.photoNote}</p>}
      </div>

      <div className="product-page__content">
        <p className="product-page__breadcrumb"><Link to="/shop">Shop</Link> / {product.name}</p>
        <div className="product-page__heading">
          <h1>{product.name}</h1>
          <p className={`product-page__stock${available ? '' : ' is-unavailable'}`}><span />{!available ? 'Unavailable' : mode === 'ready' ? 'In stock' : 'Pre-order'}</p>
        </div>
        <p className="product-page__price">{formatCurrency(price)}</p>
        <p className="product-page__description">{product.description}</p>

        {canReady && canPreorder && <div className="product-options__modes" role="radiogroup" aria-label="How would you like it?">
          <button type="button" role="radio" aria-checked={mode === 'ready'} className={mode === 'ready' ? 'is-active' : ''} onClick={() => { modeChosen.current = true; setMode('ready'); }}><strong>Ready to wear</strong><span>Ships in 1–3 days</span></button>
          <button type="button" role="radio" aria-checked={mode === 'preorder'} className={mode === 'preorder' ? 'is-active' : ''} onClick={() => { modeChosen.current = true; setMode('preorder'); }}><strong>Made for you</strong><span>{product.leadTime}</span></button>
        </div>}

        <div className="product-options" ref={optionsRef} tabIndex="-1">
          {mode === 'ready' && <fieldset className="product-options__group">
            <legend>Choose your pair <small>{readyPieces.length} available</small></legend>
            <div className="product-options__pieces">{readyPieces.map((item) => {
              const left = Object.values(item.stock).reduce((sum, value) => sum + value, 0);
              return <button type="button" key={item.key} className={pieceKey === item.key ? 'is-active' : ''} aria-pressed={pieceKey === item.key} onClick={() => setPieceKey(item.key)}>
                <img src={item.images[0]} alt="" />
                <span><strong>{item.label}</strong><small>{left <= 3 ? `Only ${left} left` : `${left} in stock`}{item.price !== product.price ? ` · ${formatCurrency(item.price)}` : ''}</small></span>
              </button>;
            })}</div>
          </fieldset>}

          {mode === 'preorder' && <>
            <fieldset className="product-options__group">
              <legend>Denim <small>{selectedDenim?.name || 'Choose a colour'}</small></legend>
              <div className="product-options__denims">{product.denimOptions.map((option) => <button type="button" key={option.id} className={denim === option.id ? 'is-active' : ''} aria-pressed={denim === option.id} aria-label={option.name} title={option.name} onClick={() => { setDenim(option.id); setMessage({ text: '', tone: '' }); }} style={option.image ? { backgroundImage: `url("${option.image}")` } : { backgroundColor: option.hex }} />)}</div>
            </fieldset>
            <fieldset className="product-options__group">
              <legend>Ankara print <small>{selectedPrint?.name || 'Choose a print'}</small></legend>
              <div className="product-options__prints">{product.printOptions.map((option) => <button type="button" key={option.id} className={print === option.id ? 'is-active' : ''} aria-pressed={print === option.id} onClick={() => { setPrint(option.id); setMessage({ text: '', tone: '' }); }}>
                <img src={option.image} alt="" /><span>{option.name}</span>
              </button>)}</div>
            </fieldset>
          </>}

          <fieldset className="product-page__sizes">
            <legend>Size</legend>
            <div>{sizes.map((option) => {
              const soldOut = mode === 'ready' && !(piece?.stock[option] > 0);
              return <button key={option} type="button" disabled={soldOut} className={`${size === option ? 'is-active' : ''}${soldOut ? ' is-sold-out' : ''}`} aria-pressed={size === option} aria-label={soldOut ? `${option}, sold out` : option} onClick={() => { setSize(option); setQuantity(1); setMessage({ text: '', tone: '' }); }}>{option}</button>;
            })}</div>
            <Link to="/size-guide">Size guide</Link>
          </fieldset>
          {leftInSize !== null && leftInSize > 0 && leftInSize <= 3 && <p className="product-options__low">Only {leftInSize} left in size {size}</p>}
        </div>

        <div className="product-page__quantity"><span>Quantity</span><div><button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} aria-label="Decrease quantity"><Minus /></button><output>{quantity}</output><button type="button" onClick={() => setQuantity((value) => Math.min(maxQuantity, value + 1))} aria-label="Increase quantity" disabled={quantity >= maxQuantity}><Plus /></button></div></div>
        {message.text && <div className={`product-page__message${message.tone === 'success' ? ' is-success' : ''}`} role={message.tone === 'success' ? 'status' : 'alert'}>{message.text}{message.tone === 'success' && <Link to="/cart">View shopping bag</Link>}</div>}
        <div className="product-page__actions">
          <button className="product-page__add" type="button" disabled={!available} onClick={addToBag}>Add to bag</button>
          <button className="product-page__order-now" type="button" disabled={!available} onClick={buyNow}>{mode === 'preorder' ? 'Pre-order now' : 'Buy now'}</button>
        </div>

        <div className="product-page__notice"><Truck aria-hidden="true" /><p>{mode === 'ready'
          ? 'In stock. Ships in 1–3 days. Delivery fee is paid to the rider.'
          : <>Made for you after payment. <strong>{product.leadTime}.</strong> {REFUND_NOTE}</>}</p></div>

        {product.allowCustomRequests && <Link className="product-options__custom" to={`/custom-request?style=${encodeURIComponent(product.slug)}`}>
          <Scissors aria-hidden="true" /><span><strong>Have your own Ankara?</strong> Send us a photo and we’ll make your {product.name.split(' ')[0]} with it.</span>
        </Link>}

        <div className="product-page__accordions">
          <details><summary>Product Details <ChevronDown aria-hidden="true" /></summary>
            <p>{product.story || product.description}</p>
            {product.details.length > 0 && <ul>{product.details.map((detail) => <li key={detail}>{detail}</li>)}</ul>}
          </details>
          <details><summary>Size &amp; Fit <ChevronDown aria-hidden="true" /></summary><p>Available in {product.sizes.join(', ')}. Check the <Link to="/size-guide">IRIS size guide</Link> before ordering.</p></details>
          <details><summary>Pre-orders &amp; Delivery <ChevronDown aria-hidden="true" /></summary><p>Pre-order pieces are made for you after payment and are {product.leadTime.toLowerCase()}. Ready-to-wear pieces ship in 1–3 days. {REFUND_NOTE}</p></details>
        </div>
      </div>
    </Container>

    <Container className="product-reviews">
      <div className="product-reviews__heading"><div><p className="eyebrow">From our customers</p><h2>Reviews</h2></div></div>
      <div className="product-reviews__empty"><p>A considered experience, in your words.</p><span>Customer reviews will appear here once they are available.</span></div>
    </Container>
  </div>;
}
