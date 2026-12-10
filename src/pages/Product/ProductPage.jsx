import { useCallback, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronDown, Minus, Plus, Truck } from 'lucide-react';
import Container from '../../components/common/Container';
import ImagePlaceholder from '../../components/common/ImagePlaceholder';
import WishlistButton from '../../components/product/WishlistButton';
import ReviewModal from '../../components/product/ReviewModal';
import { products } from '../../data/products';
import { useCart } from '../../hooks/useCart';
import { formatCurrency } from '../../utils/formatCurrency';
import { getProductBySlug } from '../../utils/productHelpers';

export default function ProductPage() {
  const { productSlug } = useParams();
  const navigate = useNavigate();
  const product = getProductBySlug(products, productSlug);
  const { addItem } = useCart();
  const [selectedImage, setSelectedImage] = useState(0);
  const [size, setSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState('');
  const [reviewOpen, setReviewOpen] = useState(false);
  const sizeGroupRef = useRef(null);
  const closeReview = useCallback(() => setReviewOpen(false), []);

  if (!product) return <section className="page-section"><Container><h1>Product not found</h1><Link to="/shop">Return to shop</Link></Container></section>;
  const galleryViews = product.images.length > 1
    ? product.images.map((src) => ({ src, position: 'center' }))
    : [{ src: product.images[0], position: 'center' }, { src: product.images[0], position: 'center bottom' }];
  const addToBag = () => {
    const result = addItem(product, { size, quantity });
    if (!result.ok) { setMessage(result.error); sizeGroupRef.current?.focus(); return false; }
    setMessage(`${product.name}, size ${size}, was added to your bag.`);
    return true;
  };
  const orderNow = () => { if (addToBag()) navigate('/cart'); };

  return <div className="product-detail-page">
    <Container className="product-page">
      <div className="product-page__gallery">
        <div className="product-page__thumbnails" aria-label="Product images">{galleryViews.map((view, index) => <button type="button" className={`${selectedImage === index ? 'is-active' : ''}${index === 1 && product.images.length === 1 ? ' is-detail' : ''}`} key={`${view.src}-${index}`} onClick={() => setSelectedImage(index)} aria-label={`View ${index === 1 && product.images.length === 1 ? 'product detail' : `image ${index + 1}`}`}><img src={view.src} alt="" style={{ objectPosition: view.position }} /></button>)}</div>
        <div className={`product-page__media${selectedImage === 1 && product.images.length === 1 ? ' is-detail' : ''}`}>{galleryViews[selectedImage]?.src ? <img src={galleryViews[selectedImage].src} alt={product.name} style={{ objectPosition: galleryViews[selectedImage].position }} /> : <ImagePlaceholder label="Product photography coming soon" alt={`${product.name} placeholder`} />}<WishlistButton product={product} direct /></div>
      </div>

      <div className="product-page__content">
        <p className="product-page__breadcrumb"><Link to="/shop">Shop</Link> / {product.name}</p>
        <div className="product-page__heading"><h1>{product.name}</h1><p className={`product-page__stock${product.inStock ? '' : ' is-unavailable'}`}><span />{product.inStock ? 'In stock' : 'Unavailable'}</p></div>
        <p className="product-page__price">{formatCurrency(product.price)}</p>
        <p className="product-page__description">{product.description}</p>

        <fieldset ref={sizeGroupRef} className="product-page__sizes" tabIndex="-1">
          <legend>Size</legend>
          <div>{product.sizes.map((option) => <button key={option} type="button" className={size === option ? 'is-active' : ''} aria-pressed={size === option} onClick={() => { setSize(option); setMessage(''); }}>{option}</button>)}</div>
          <Link to="/size-guide">Size guide</Link>
        </fieldset>
        <div className="product-page__quantity"><span>Quantity</span><div><button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} aria-label="Decrease quantity"><Minus /></button><output>{quantity}</output><button type="button" onClick={() => setQuantity((value) => Math.min(10, value + 1))} aria-label="Increase quantity"><Plus /></button></div></div>
        {message && <div className={`product-page__message${message.includes('added') ? ' is-success' : ''}`} role={message.includes('added') ? 'status' : 'alert'}>{message}{message.includes('added') && <Link to="/cart">View shopping bag</Link>}</div>}
        <div className="product-page__actions">
          <button className="product-page__add" type="button" disabled={!product.inStock} onClick={addToBag}>Add to bag</button>
          <button className="product-page__order-now" type="button" disabled={!product.inStock} onClick={orderNow}>Order Now</button>
        </div>
        <div className="product-page__notice"><Truck aria-hidden="true" /><p>Delivery timing will be confirmed when ordering.</p></div>

        <div className="product-page__accordions">
          <details><summary>Product Details <ChevronDown aria-hidden="true" /></summary><p>{product.story || product.description}</p></details>
          <details><summary>Size &amp; Fit <ChevronDown aria-hidden="true" /></summary><p>Available in {product.sizes.join(', ')}. Consult the IRIS size guide before ordering.</p></details>
        </div>
      </div>
    </Container>

    <Container className="product-reviews">
      <div className="product-reviews__heading"><div><p className="eyebrow">From our customers</p><h2>Reviews</h2></div><button type="button" onClick={() => setReviewOpen(true)}>Add a Review</button></div>
      <div className="product-reviews__empty"><p>A considered experience, in your words.</p><span>Customer reviews will appear here once they are available.</span></div>
    </Container>
    <ReviewModal open={reviewOpen} onClose={closeReview} product={product} />
  </div>;
}
