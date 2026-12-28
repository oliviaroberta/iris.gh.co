import { Link } from 'react-router-dom';
import Container from '../../components/common/Container';
import WishlistButton from '../../components/product/WishlistButton';
import { useCatalog } from '../../hooks/useCatalog';
import { formatCurrency } from '../../utils/formatCurrency';

export default function CollectionPreview() {
  const { products } = useCatalog();
  const edition = products.filter((product) => product.collection === 'heritage-denim-edition');

  return <section className="home-shop-edition">
    <Container>
      <div className="home-shop-edition__heading">
        <div>
          <p className="eyebrow">SS26 Heritage Denim Edition</p>
          <h2>Shop the edition</h2>
        </div>
        <Link className="home-shop-edition__all" to="/shop">View all</Link>
      </div>
      <div className="home-shop-edition__grid">
        {edition.map((product) => (
          <article className="home-shop-edition__card" key={product.id}>
            <div className="home-shop-edition__media">
              <Link to={`/shop/${product.slug}`} aria-label={`View ${product.name}`}>
                <img src={product.images[0]} alt={product.name} loading="lazy" />
                {product.images[1] && <img className="home-shop-edition__alt" src={product.images[1]} alt="" aria-hidden="true" loading="lazy" />}
              </Link>
              <WishlistButton product={product} />
            </div>
            <div className="home-shop-edition__details">
              <h3><Link to={`/shop/${product.slug}`}>{product.name}</Link></h3>
              {product.subtitle && <p>{product.subtitle}</p>}
              <p className="home-shop-edition__price">{formatCurrency(product.price)}</p>
              <p className="home-shop-edition__availability">{product.hasReadyStock ? 'In stock' : product.canPreorder ? 'Pre-order' : 'Sold out'}</p>
            </div>
          </article>
        ))}
      </div>
    </Container>
  </section>;
}
