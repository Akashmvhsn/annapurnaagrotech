import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ChevronLeft, SlidersHorizontal, PackageSearch, X } from 'lucide-react';
import { api } from '../api';
import { useStore } from '../context/StoreContext';
import SearchBar from '../components/SearchBar';
import { ProductGrid } from '../components/ProductCard';
import Loader, { EmptyState, Pagination } from '../components/Loader';
import CategoryOptions from '../components/CategoryOptions';
import { mainCategoryOf } from '../utils/categories';

const FLAG_LABELS = { featured: 'Featured', new: 'New Arrivals', trending: 'Trending', offers: 'Offers', rental: 'Available for Rent' };

export default function Products() {
  const { slug } = useParams();
  const [sp, setSp] = useSearchParams();
  const navigate = useNavigate();
  const { categories } = useStore();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [price, setPrice] = useState({ min: sp.get('minPrice') || '', max: sp.get('maxPrice') || '' });

  const q = sp.get('q') || '';
  const flag = sp.get('flag') || '';
  const sort = sp.get('sort') || 'newest';
  const stock = sp.get('stock') || '';
  const spKey = sp.toString();

  useEffect(() => {
    const params = new URLSearchParams(spKey);
    if (slug) params.set('category', slug);
    params.set('limit', '24');
    let alive = true;
    setData(null);
    setError('');
    api.get(`/products?${params}`).then((r) => alive && setData(r)).catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [spKey, slug]);

  const update = (key, value) => {
    const next = new URLSearchParams(sp);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSp(next);
  };

  const changeCategory = (value) => {
    const next = new URLSearchParams(sp);
    next.delete('page');
    const qs = next.toString() ? `?${next}` : '';
    navigate(value ? `/category/${value}${qs}` : `/products${qs}`);
  };

  // Subcategory chips: on a main category or one of its subcategories, list its subcategories
  const current = slug ? categories.find((c) => c.slug === slug) : null;
  const main = mainCategoryOf(current, categories);
  const subs = main ? categories.filter((c) => c.parent && String(c.parent) === String(main._id)) : [];

  const title = current?.name || data?.category?.name || FLAG_LABELS[flag] || (q ? `Results for “${q}”` : 'All Products');
  const activeFilters = [q, flag, stock, sp.get('minPrice'), sp.get('maxPrice')].filter(Boolean).length;

  return (
    <div className="container">
      <div className="page-head">
        <button className="icon-btn" onClick={() => navigate(-1)} aria-label="Back"><ChevronLeft size={22} /></button>
        <div>
          {current?.parent && main && main !== current && (
            <Link to={`/category/${main.slug}`} className="crumbs">{main.name} ›</Link>
          )}
          <h1 className="page-title">{title}</h1>
        </div>
      </div>
      <SearchBar initial={q} />

      {subs.length > 0 && (
        <nav className="subcats" aria-label={`${main.name} types`}>
          <button className={current === main ? 'active' : ''} onClick={() => changeCategory(main.slug)}>
            All {main.name} <span>{main.productCount}</span>
          </button>
          {subs.map((c) => (
            <button key={c._id} className={current === c ? 'active' : ''} onClick={() => changeCategory(c.slug)}>
              {c.name} <span>{c.productCount}</span>
            </button>
          ))}
        </nav>
      )}

      <div className="toolbar">
        <span className="muted">{data ? `${data.total} product${data.total === 1 ? '' : 's'}` : ' '}</span>
        <div className="toolbar-right">
          <button className="btn btn-light btn-sm" onClick={() => setShowFilters((s) => !s)}>
            <SlidersHorizontal size={16} /> Filters{activeFilters ? ` (${activeFilters})` : ''}
          </button>
          <select className="input input-sm" value={sort} onChange={(e) => update('sort', e.target.value)} aria-label="Sort by">
            <option value="newest">Newest</option>
            <option value="popular">Most popular</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="name">Name A–Z</option>
          </select>
        </div>
      </div>

      {showFilters && (
        <div className="filters card">
          <label>
            <span className="label">Category</span>
            <select className="input" value={slug || ''} onChange={(e) => changeCategory(e.target.value)}>
              <option value="">All categories</option>
              <CategoryOptions categories={categories} valueKey="slug" />
            </select>
          </label>
          <label>
            <span className="label">Show</span>
            <select className="input" value={flag} onChange={(e) => update('flag', e.target.value)}>
              <option value="">Everything</option>
              {Object.entries(FLAG_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>
            <span className="label">Availability</span>
            <select className="input" value={stock} onChange={(e) => update('stock', e.target.value)}>
              <option value="">Any</option>
              <option value="available">Hide out of stock</option>
              <option value="in_stock">In stock only</option>
            </select>
          </label>
          <form
            className="price-range"
            onSubmit={(e) => {
              e.preventDefault();
              const next = new URLSearchParams(sp);
              if (price.min) next.set('minPrice', price.min); else next.delete('minPrice');
              if (price.max) next.set('maxPrice', price.max); else next.delete('maxPrice');
              next.delete('page');
              setSp(next);
            }}
          >
            <span className="label">Price (₹)</span>
            <div>
              <input className="input" type="number" min="0" placeholder="Min" value={price.min} onChange={(e) => setPrice({ ...price, min: e.target.value })} />
              <input className="input" type="number" min="0" placeholder="Max" value={price.max} onChange={(e) => setPrice({ ...price, max: e.target.value })} />
              <button className="btn btn-primary btn-sm">Apply</button>
            </div>
          </form>
          {activeFilters > 0 && (
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setPrice({ min: '', max: '' });
                setSp(new URLSearchParams(sort !== 'newest' ? { sort } : {}));
              }}
            >
              <X size={16} /> Clear filters
            </button>
          )}
        </div>
      )}

      {error ? (
        <EmptyState icon={PackageSearch} title="Could not load products" text={error} />
      ) : !data ? (
        <Loader />
      ) : data.items.length ? (
        <>
          <ProductGrid items={data.items} />
          <Pagination page={data.page} pages={data.pages} onChange={(p) => update('page', String(p))} />
        </>
      ) : (
        <EmptyState icon={PackageSearch} title="No products found" text="Try a different search, or tell us what you need.">
          <Link to={`/contact?type=suggestion${q ? `&product=${encodeURIComponent(q)}` : ''}`} className="btn btn-primary">Request this product</Link>
        </EmptyState>
      )}
    </div>
  );
}
