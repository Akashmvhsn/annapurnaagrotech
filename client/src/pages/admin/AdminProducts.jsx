import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PlusCircle, Pencil, Trash2, RotateCcw, Eye, EyeOff, Star, ExternalLink, Search, Package } from 'lucide-react';
import { api } from '../../api';
import { useToast } from '../../context/ToastContext';
import SmartImage from '../../components/SmartImage';
import Loader, { EmptyState, Pagination } from '../../components/Loader';
import { formatPrice, STOCK_LABELS, formatDate } from '../../utils/format';
import CategoryOptions from '../../components/CategoryOptions';
import { categoryLabel } from '../../utils/categories';

const TABS = [
  { key: 'active', label: 'Live' },
  { key: 'hidden', label: 'Hidden' },
  { key: 'deleted', label: 'Trash' },
];

export default function AdminProducts() {
  const [sp, setSp] = useSearchParams();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [q, setQ] = useState(sp.get('q') || '');
  const [reload, setReload] = useState(0);

  const status = sp.get('status') || 'active';
  const spKey = sp.toString();

  useEffect(() => {
    api.get('/categories/admin/all').then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(spKey);
    params.set('status', status);
    params.set('limit', '25');
    setData(null);
    api.get(`/products/admin/list?${params}`).then(setData).catch((e) => toast(e.message, 'error'));
  }, [spKey, status, reload, toast]);

  const update = (key, value) => {
    const next = new URLSearchParams(sp);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSp(next);
  };

  async function action(fn, msg) {
    try {
      await fn();
      toast(msg);
      setReload((r) => r + 1);
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  const patch = (p, body, msg) => action(() => api.patch(`/products/${p._id}`, body), msg);

  return (
    <div>
      <div className="admin-head">
        <h1>Products</h1>
        <Link to="/admin/products/new" className="btn btn-primary"><PlusCircle size={18} /> Add Product</Link>
      </div>

      <div className="seg">
        {TABS.map((t) => (
          <button key={t.key} className={status === t.key ? 'active' : ''} onClick={() => update('status', t.key === 'active' ? '' : t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="admin-filters">
        <form className="input-icon" onSubmit={(e) => { e.preventDefault(); update('q', q.trim()); }}>
          <input className="input" placeholder="Search name, brand, model…" value={q} onChange={(e) => setQ(e.target.value)} />
          <button aria-label="Search"><Search size={18} /></button>
        </form>
        <select className="input" value={sp.get('category') || ''} onChange={(e) => update('category', e.target.value)}>
          <option value="">All categories</option>
          <CategoryOptions categories={categories} />
        </select>
        <select className="input" value={sp.get('stock') || ''} onChange={(e) => update('stock', e.target.value)}>
          <option value="">Any stock</option>
          {Object.entries(STOCK_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {!data ? <Loader /> : !data.items.length ? (
        <EmptyState icon={Package} title={status === 'deleted' ? 'Trash is empty' : 'No products found'}>
          {status !== 'deleted' && <Link to="/admin/products/new" className="btn btn-primary">Add your first product</Link>}
        </EmptyState>
      ) : (
        <>
          <p className="muted small">{data.total} product(s)</p>
          <div className="table-wrap card">
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th className="hide-mobile">Views / Enq.</th>
                  <th className="right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <div className="t-prod">
                        <SmartImage src={p.image} alt="" iconSize={18} />
                        <div>
                          <strong>{p.name}</strong>
                          <div className="muted small">
                            {[p.brand, p.isFeatured && '★ Featured', p.isNewArrival && 'New', p.isTrending && 'Trending', p.rentalAvailable && 'Rental'].filter(Boolean).join(' · ')}
                          </div>
                          {status === 'deleted' && <div className="muted small">Deleted {formatDate(p.deletedAt)}</div>}
                        </div>
                      </div>
                    </td>
                    <td>{categoryLabel(p.category) || <span className="muted">—</span>}</td>
                    <td>
                      {formatPrice(p.price)}
                      {p.mrp > p.price && <div className="muted small"><s>{formatPrice(p.mrp)}</s></div>}
                    </td>
                    <td>
                      {status === 'deleted' ? STOCK_LABELS[p.stockStatus] : (
                        <select className="input input-sm" value={p.stockStatus} onChange={(e) => patch(p, { stockStatus: e.target.value }, 'Stock updated')}>
                          {Object.entries(STOCK_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                        </select>
                      )}
                    </td>
                    <td className="hide-mobile">{p.views} / {p.enquiryCount}</td>
                    <td>
                      <div className="t-actions">
                        {status === 'deleted' ? (
                          <button className="btn btn-light btn-sm" onClick={() => action(() => api.patch(`/products/${p._id}/restore`), 'Product restored')}>
                            <RotateCcw size={16} /> Restore
                          </button>
                        ) : (
                          <>
                            <button className="icon-btn" title={p.isFeatured ? 'Unfeature' : 'Feature on home page'} onClick={() => patch(p, { isFeatured: !p.isFeatured }, p.isFeatured ? 'Removed from featured' : 'Marked as featured')}>
                              <Star size={18} fill={p.isFeatured ? '#f6c343' : 'none'} color={p.isFeatured ? '#d9a514' : 'currentColor'} />
                            </button>
                            <button className="icon-btn" title={p.isActive ? 'Hide from website' : 'Show on website'} onClick={() => patch(p, { isActive: !p.isActive }, p.isActive ? 'Hidden from website' : 'Now visible on website')}>
                              {p.isActive ? <Eye size={18} /> : <EyeOff size={18} />}
                            </button>
                            {p.isActive && (
                              <a className="icon-btn" title="View on website" href={`/product/${p.slug}`} target="_blank" rel="noreferrer"><ExternalLink size={18} /></a>
                            )}
                            <Link className="icon-btn" title="Edit" to={`/admin/products/${p._id}/edit`}><Pencil size={18} /></Link>
                            <button
                              className="icon-btn danger"
                              title="Move to trash"
                              onClick={() => window.confirm(`Move "${p.name}" to trash? You can restore it later.`) && action(() => api.del(`/products/${p._id}`), 'Moved to trash')}
                            >
                              <Trash2 size={18} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={data.page} pages={data.pages} onChange={(p) => update('page', String(p))} />
        </>
      )}
    </div>
  );
}
