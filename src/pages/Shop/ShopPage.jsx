import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, ShoppingBag, SlidersHorizontal, X } from 'lucide-react';
import Container from '../../components/common/Container';
import WishlistButton from '../../components/product/WishlistButton';
import { useCatalog } from '../../hooks/useCatalog';
import { formatCurrency } from '../../utils/formatCurrency';
import './shop.css';


export default function ShopPage() {
  const { products, collections } = useCatalog();
  const catalogMaxPrice = Math.ceil(Math.max(...products.map((product) => product.price), 0) / 100) * 100;
  const initialFilters = useMemo(() => ({ categories: [], collections: [], shopBy: [], priceMax: Infinity }), []);
  const [searchParams] = useSearchParams();
  const requestedCollection = searchParams.get('collection') || '';
  const collection = collections.some((item) => item.slug === requestedCollection) ? requestedCollection : '';
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState(initialFilters);
  const [sort, setSort] = useState('featured');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterButtonRef = useRef(null);
  const drawerRef = useRef(null);

  const visibleProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const filtered = products.filter((product) => {
      const searchable = [product.name, product.designName, product.subtitle, product.category].filter(Boolean).join(' ').toLowerCase();
      const isWideLeg = /wide[ -]leg/i.test(product.name);
      return (!collection || product.collection === collection)
        && (!normalizedQuery || searchable.includes(normalizedQuery))
        && (!filters.categories.length || filters.categories.some((value) => (value === 'jeans' ? product.category === 'Jeans' : value === 'wide-leg' && isWideLeg)))
        && (!filters.collections.length || filters.collections.includes(product.collection))
        && (!filters.shopBy.length || filters.shopBy.some((value) => (value === 'new' ? product.isNew === true : value === 'ready' ? product.hasReadyStock : value === 'preorder' ? product.canPreorder : value === 'featured' && product.featured === true)))
        && product.price <= filters.priceMax;
    });
    return [...filtered].sort((a, b) => {
      if (sort === 'name-asc') return a.name.localeCompare(b.name);
      if (sort === 'name-desc') return b.name.localeCompare(a.name);
      return Number(b.featured) - Number(a.featured);
    });
  }, [collection, filters, products, query, sort]);

  const hasActiveFilters = Boolean(query.trim() || filters.categories.length || filters.collections.length || filters.shopBy.length || Number.isFinite(filters.priceMax) && filters.priceMax < catalogMaxPrice);
  const clearFilters = () => { setQuery(''); setFilters(initialFilters); };
  const toggleFilter = (group, value) => setFilters((current) => ({
    ...current,
    [group]: current[group].includes(value) ? current[group].filter((item) => item !== value) : [...current[group], value],
  }));

  useEffect(() => {
    if (!filtersOpen) return undefined;
    const drawer = drawerRef.current;
    const previousOverflow = document.body.style.overflow;
    const focusableSelector = 'button:not([disabled]), input:not([disabled]), select:not([disabled])';
    const getFocusable = () => [...drawer.querySelectorAll(focusableSelector)];
    document.body.style.overflow = 'hidden';
    getFocusable()[0]?.focus();
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') { setFiltersOpen(false); return; }
      if (event.key !== 'Tab') return;
      const focusable = getFocusable();
      const first = focusable[0];
      const last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    drawer.addEventListener('keydown', handleKeyDown);
    return () => {
      drawer.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      filterButtonRef.current?.focus();
    };
  }, [filtersOpen]);

  return (
    <section className="shop-catalog" aria-labelledby="shop-products-title">
      <h1 id="shop-products-title" className="visually-hidden">Shop IRIS pieces</h1>
      <Container className="shop-catalog__container">
        <aside className="shop-filter-sidebar" aria-label="Product filters">
          <FilterControls filters={filters} maxPrice={catalogMaxPrice} collections={collections} onToggle={toggleFilter} onPriceChange={(priceMax) => setFilters((current) => ({ ...current, priceMax }))} />
        </aside>
        <div className="shop-results">
          <div className="shop-toolbar">
            <label className="shop-search"><span className="visually-hidden">Search pieces</span><Search aria-hidden="true" size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search pieces" type="search" /></label>
            <div className="shop-toolbar__controls">
              <button ref={filterButtonRef} className="shop-mobile-filter" type="button" onClick={() => setFiltersOpen(true)} aria-haspopup="dialog"><SlidersHorizontal aria-hidden="true" size={17} /> Filters</button>
              <p aria-live="polite">{visibleProducts.length} {visibleProducts.length === 1 ? 'Piece' : 'Pieces'}</p>
              <label className="shop-sort"><span>Sort</span><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort products"><option value="featured">Featured</option><option value="name-asc">Name: A–Z</option><option value="name-desc">Name: Z–A</option></select></label>
            </div>
          </div>
          {visibleProducts.length ? (
            <div className="shop-product-grid">
              {visibleProducts.map((product) => (
                <article className="shop-product-card" key={product.id}>
                  <div className="shop-product-card__media-wrap"><Link className="shop-product-card__media" to={`/shop/${product.slug}`} aria-label={`View ${product.name}`}><img src={product.images[0]} alt={product.name} />{product.images[1] && <img className="shop-product-card__alt" src={product.images[1]} alt="" aria-hidden="true" loading="lazy" />}</Link><WishlistButton product={product} /></div>
                  <div className="shop-product-card__details"><div><h2><Link to={`/shop/${product.slug}`}>{product.name}</Link></h2><p className="shop-product-card__price">{formatCurrency(product.price)}</p><p className={`shop-product-card__availability${product.hasReadyStock ? ' is-ready' : ''}`}>{product.hasReadyStock ? (product.canPreorder ? 'In stock · or pre-order' : 'In stock') : product.canPreorder ? 'Pre-order' : 'Sold out'}</p></div><Link className="shop-product-card__bag" to={`/shop/${product.slug}`} aria-label={`Choose options for ${product.name}`}><ShoppingBag aria-hidden="true" size={20} /></Link></div>
                </article>
              ))}
            </div>
          ) : (
            <div className="shop-empty"><h2>{products.length ? 'No pieces found' : 'The collection is coming soon'}</h2><p>{products.length ? 'Try adjusting your filters or search to discover more IRIS pieces.' : 'New IRIS pieces will be revealed here soon.'}</p>{products.length > 0 && <button type="button" onClick={clearFilters}>Clear Filters</button>}</div>
          )}
        </div>
      </Container>
      {filtersOpen && (
        <div className="shop-filter-drawer" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setFiltersOpen(false); }}>
          <div ref={drawerRef} className="shop-filter-drawer__panel" role="dialog" aria-modal="true" aria-labelledby="mobile-filter-title">
            <div className="shop-filter-drawer__header"><h2 id="mobile-filter-title">Filters</h2><button type="button" onClick={() => setFiltersOpen(false)} aria-label="Close filters"><X aria-hidden="true" /></button></div>
            <FilterControls filters={filters} maxPrice={catalogMaxPrice} collections={collections} onToggle={toggleFilter} onPriceChange={(priceMax) => setFilters((current) => ({ ...current, priceMax }))} />
            <button className="shop-filter-apply" type="button" onClick={() => setFiltersOpen(false)}>Apply Filters · {visibleProducts.length} {visibleProducts.length === 1 ? 'Piece' : 'Pieces'}</button>
          </div>
        </div>
      )}
    </section>
  );
}

function FilterControls({ filters, onToggle, onPriceChange, maxPrice, collections }) {
  const priceMax = Number.isFinite(filters.priceMax) ? Math.min(filters.priceMax, maxPrice) : maxPrice;
  return <div className="shop-filter-panel">
    <FilterSection title="Category" group="categories" values={filters.categories} onToggle={onToggle} options={[["jeans", "All Jeans"], ["wide-leg", "Wide-Leg Jeans"]]} />
    <FilterSection title="Collection" group="collections" values={filters.collections} onToggle={onToggle} options={collections.map((item) => [item.slug, item.name])} />
    <FilterSection title="Shop by" group="shopBy" values={filters.shopBy} onToggle={onToggle} options={[["ready", "Ready to Ship"], ["preorder", "Pre-order"], ["new", "New Arrivals"], ["featured", "Featured Pieces"]]} />
    <section className="shop-filter-section shop-price-filter">
      <div className="shop-filter-section__divider" aria-hidden="true" />
      <h3 className="shop-filter-section__title">Price (GH₵)</h3>
      <label><span>Up to <strong>{priceMax}</strong></span><input type="range" min="0" max={maxPrice} step="50" value={priceMax} onChange={(event) => onPriceChange(Number(event.target.value))} /></label>
      <div className="shop-price-filter__range"><span>GH₵0</span><span>GH₵{maxPrice}</span></div>
    </section>
  </div>;
}

function FilterSection({ title, group, values, onToggle, options }) {
  const titleId = `shop-filter-${group}-title`;
  return <section className="shop-filter-section">
    <div className="shop-filter-section__divider" aria-hidden="true" />
    <h3 id={titleId} className="shop-filter-section__title">{title}</h3>
    <fieldset className="shop-filter-group" aria-labelledby={titleId}>
      <legend className="visually-hidden">{title}</legend>
      {options.map(([value, label]) => <label key={value}><input type="checkbox" checked={values.includes(value)} onChange={() => onToggle(group, value)} /><span aria-hidden="true" />{label}</label>)}
    </fieldset>
  </section>;
}
