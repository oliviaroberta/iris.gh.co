import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Heart, SlidersHorizontal, X } from 'lucide-react';
import Container from '../../components/common/Container';
import { products } from '../../data/products';
import { collections } from '../../data/collections';
import heroImage from '../../assets/images/waitlist/IRIS_Hero_Slide_1_IMG_4437_1920x1080.jpg';
import shopAllImage from '../../assets/images/waitlist/IMG_4395-Edit.jpg';
import heritageImage from '../../assets/images/waitlist/IMG_4525-Edit.jpg';
import comingSoonImage from '../../assets/images/collections/where-iris-begins.png';
import closingImage from '../../assets/images/waitlist/2-Edit.jpg';
import './shop.css';

const heritageCollection = 'heritage-denim-edition';
const availableSizes = [...new Set(products.flatMap((product) => product.sizes))];

export default function ShopPage() {
  const [searchParams] = useSearchParams();
  const requestedCollection = searchParams.get('collection') || '';
  const initialCollection = collections.some((item) => item.slug === requestedCollection) ? requestedCollection : '';
  const [collection, setCollection] = useState(initialCollection);
  const [sizes, setSizes] = useState([]);
  const [sort, setSort] = useState('featured');
  const [saved, setSaved] = useState([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const productsRef = useRef(null);
  const filterButtonRef = useRef(null);
  const drawerRef = useRef(null);

  useEffect(() => {
    const nextCollection = collections.some((item) => item.slug === requestedCollection) ? requestedCollection : '';
    setCollection(nextCollection);
  }, [requestedCollection]);

  useEffect(() => {
    if (!filtersOpen) return undefined;
    const drawer = drawerRef.current;
    const previousOverflow = document.body.style.overflow;
    const focusableSelector = 'button:not([disabled]), select:not([disabled]), a[href]';
    const focusable = () => [...drawer.querySelectorAll(focusableSelector)];
    document.body.style.overflow = 'hidden';
    focusable()[0]?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setFiltersOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const elements = focusable();
      if (!elements.length) return;
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    drawer.addEventListener('keydown', handleKeyDown);
    return () => {
      drawer.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      filterButtonRef.current?.focus();
    };
  }, [filtersOpen]);

  const visibleProducts = useMemo(() => {
    const filtered = products.filter((product) => (
      (!collection || product.collection === collection)
      && (!sizes.length || sizes.some((size) => product.sizes.includes(size)))
    ));

    return [...filtered].sort((a, b) => {
      if (sort === 'name-asc') return a.name.localeCompare(b.name);
      if (sort === 'name-desc') return b.name.localeCompare(a.name);
      return Number(b.featured) - Number(a.featured);
    });
  }, [collection, sizes, sort]);

  const scrollToProducts = () => productsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const selectCollection = (value) => {
    setCollection(value);
    requestAnimationFrame(scrollToProducts);
  };
  const toggleSize = (size) => setSizes((current) => (
    current.includes(size) ? current.filter((item) => item !== size) : [...current, size]
  ));
  const resetFilters = () => {
    setCollection('');
    setSizes([]);
  };
  const toggleSaved = (productId) => setSaved((current) => (
    current.includes(productId) ? current.filter((id) => id !== productId) : [...current, productId]
  ));

  return (
    <div className="shop-page">
      <section className="shop-hero" aria-labelledby="shop-hero-title">
        <img src={heroImage} alt="IRIS model wearing African-inspired denim" />
        <div className="shop-hero__overlay" />
        <Container className="shop-hero__content">
          <p className="shop-eyebrow">The IRIS Edit</p>
          <h1 id="shop-hero-title">Denim with a Deeper Story.</h1>
          <p>Modern denim inspired by African culture, made for every version of you.</p>
          <button type="button" onClick={scrollToProducts}>Shop the Collection <ArrowRight aria-hidden="true" size={17} /></button>
        </Container>
      </section>

      <section className="shop-catalog" ref={productsRef} aria-labelledby="shop-products-title">
        <Container>
          <div className="shop-collections" aria-labelledby="shop-collections-title">
            <header className="shop-section-heading">
              <h2 id="shop-collections-title">Shop by Collection</h2>
            </header>
            <div className="shop-collection-row">
              <button className="shop-collection-card" type="button" onClick={() => selectCollection('')} aria-pressed={!collection}>
                <span className="shop-collection-card__image"><img src={shopAllImage} alt="Shop all IRIS denim" /></span>
                <strong>Shop All</strong>
              </button>
              <button className="shop-collection-card" type="button" onClick={() => selectCollection(heritageCollection)} aria-pressed={collection === heritageCollection}>
                <span className="shop-collection-card__image"><img src={heritageImage} alt="IRIS Heritage Denim collection" /></span>
                <strong>Heritage Denim</strong>
              </button>
              <div className="shop-collection-card shop-collection-card--coming" aria-label="Coming Soon">
                <span className="shop-collection-card__image"><img src={comingSoonImage} alt="A future IRIS collection preview" /></span>
                <strong>Coming Soon</strong>
              </div>
            </div>
          </div>
          <div className="shop-catalog__layout">
            <aside className="shop-filter-sidebar" aria-label="Product filters">
              <FilterControls collection={collection} sizes={sizes} onCollection={setCollection} onSize={toggleSize} onReset={resetFilters} />
            </aside>

          <div className="shop-results">
            <div className="shop-toolbar">
              <div>
                <h2 id="shop-products-title">All Products</h2>
                <p>Showing {visibleProducts.length ? `1–${visibleProducts.length}` : '0'} of {visibleProducts.length} {visibleProducts.length === 1 ? 'piece' : 'pieces'}</p>
              </div>
              <button ref={filterButtonRef} className="shop-mobile-filter" type="button" onClick={() => setFiltersOpen(true)} aria-haspopup="dialog"><SlidersHorizontal size={18} /> Filter</button>
              <label className="shop-sort">Sort by
                <select value={sort} onChange={(event) => setSort(event.target.value)}>
                  <option value="featured">Featured</option>
                  <option value="name-asc">Name: A–Z</option>
                  <option value="name-desc">Name: Z–A</option>
                </select>
              </label>
            </div>

            {visibleProducts.length ? (
              <div className="shop-product-grid">
                {visibleProducts.map((product) => (
                  <article className="shop-product-card" key={product.id}>
                    <div className="shop-product-card__media">
                      <Link to={`/shop/${product.slug}`} aria-label={`View ${product.name}`}><img src={product.images[0]} alt={product.name} /></Link>
                      <button type="button" className="shop-product-card__heart" aria-label={`${saved.includes(product.id) ? 'Remove' : 'Add'} ${product.name} ${saved.includes(product.id) ? 'from' : 'to'} wishlist`} aria-pressed={saved.includes(product.id)} onClick={() => toggleSaved(product.id)}><Heart size={20} fill={saved.includes(product.id) ? 'currentColor' : 'none'} /></button>
                    </div>
                    <div className="shop-product-card__copy">
                      <p>{product.subtitle}</p>
                      <h3><Link to={`/shop/${product.slug}`}>{product.name}</Link></h3>
                      <p className="shop-product-card__description">{product.description}</p>
                      <Link className="shop-product-card__action" to={`/shop/${product.slug}`}>View Piece <ArrowRight aria-hidden="true" size={15} /></Link>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="shop-empty">
                <h3>No pieces match these filters.</h3>
                <p>Try another size or clear your filters to see the full IRIS edit.</p>
                <button type="button" onClick={resetFilters}>View all pieces</button>
              </div>
            )}
            </div>
          </div>
        </Container>
      </section>

      <section className="shop-closing" aria-labelledby="shop-closing-title">
        <img src={closingImage} alt="Close-up detail of IRIS denim and African print" />
        <div className="shop-closing__overlay" />
        <Container className="shop-closing__content">
          <h2 id="shop-closing-title">Rooted in Culture.<br />Designed for What&apos;s Next.</h2>
          <p>Every pair tells a story of heritage, confidence and modern African style.</p>
          <button type="button" onClick={() => selectCollection(heritageCollection)}>Explore the Collection <ArrowRight aria-hidden="true" size={17} /></button>
        </Container>
      </section>

      {filtersOpen && (
        <div className="shop-filter-drawer" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setFiltersOpen(false); }}>
          <div ref={drawerRef} className="shop-filter-drawer__panel" role="dialog" aria-modal="true" aria-labelledby="mobile-filter-title">
            <div className="shop-filter-drawer__header"><h2 id="mobile-filter-title">Filter products</h2><button type="button" onClick={() => setFiltersOpen(false)} aria-label="Close filters"><X /></button></div>
            <FilterControls collection={collection} sizes={sizes} onCollection={setCollection} onSize={toggleSize} onReset={resetFilters} />
            <button className="shop-filter-apply" type="button" onClick={() => setFiltersOpen(false)}>Show {visibleProducts.length} {visibleProducts.length === 1 ? 'piece' : 'pieces'}</button>
          </div>
        </div>
      )}
    </div>
  );
}

function FilterControls({ collection, sizes, onCollection, onSize, onReset }) {
  return (
    <div className="shop-filter-panel">
      <div className="shop-filter-panel__top"><h2>Filter by</h2><button type="button" onClick={onReset}>Reset</button></div>
      <fieldset>
        <legend>Collection</legend>
        <button type="button" className={!collection ? 'is-active' : ''} aria-pressed={!collection} onClick={() => onCollection('')}>All Collections</button>
        <button type="button" className={collection === heritageCollection ? 'is-active' : ''} aria-pressed={collection === heritageCollection} onClick={() => onCollection(heritageCollection)}>Heritage Denim</button>
      </fieldset>
      <fieldset>
        <legend>Size</legend>
        <div className="shop-size-options">
          {availableSizes.map((size) => <button type="button" key={size} className={sizes.includes(size) ? 'is-active' : ''} aria-pressed={sizes.includes(size)} onClick={() => onSize(size)}>{size}</button>)}
        </div>
      </fieldset>
    </div>
  );
}
