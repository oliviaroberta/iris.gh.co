import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import Container from '../../components/common/Container';
import BackButton from '../../components/common/BackButton';
import ProductGrid from '../../components/product/ProductGrid';
import { useCatalog } from '../../hooks/useCatalog';
import { useWishlist } from '../../hooks/useWishlist';
import './WishlistPage.css';

export default function WishlistPage() {
  const { products } = useCatalog();
  const { productSlugs } = useWishlist();
  const savedProducts = productSlugs.map((slug) => products.find((product) => product.slug === slug)).filter(Boolean);

  return <section className="wishlist-page" aria-labelledby="wishlist-title">
    <Container>
      <div className="page-back page-back--inline"><BackButton fallback="/shop" /></div>
      <div className="wishlist-page__heading">
        <div>
          <h1 id="wishlist-title">Your Wishlist</h1>
          <p>{savedProducts.length} saved {savedProducts.length === 1 ? 'piece' : 'pieces'}</p>
        </div>
        <Link className="wishlist-page__link" to="/shop">Continue shopping</Link>
      </div>
      {savedProducts.length ? <ProductGrid products={savedProducts} /> : (
        <div className="wishlist-page__empty">
          <Heart className="wishlist-page__icon" aria-hidden="true" />
          <h2>No saved pieces yet</h2>
          <p>Save a piece you love and it will be waiting here.</p>
          <Link className="wishlist-page__link" to="/shop">Browse the collection</Link>
        </div>
      )}
    </Container>
  </section>;
}
