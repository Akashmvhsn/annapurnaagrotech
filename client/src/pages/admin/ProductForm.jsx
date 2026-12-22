import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Plus, Trash2, Save } from 'lucide-react';
import { api } from '../../api';
import { useToast } from '../../context/ToastContext';
import { ImageUploader, GalleryUploader } from '../../components/ImageUploader';
import Loader from '../../components/Loader';
import { STOCK_LABELS, discountPct, formatPrice } from '../../utils/format';
import CategoryOptions from '../../components/CategoryOptions';

const EMPTY = {
  name: '',
  description: '',
  price: '',
  image: '',
  highlight: '',
  mrp: '',
  gallery: [],
  category: '',
  brand: '',
  modelNumber: '',
  specifications: [],
  warranty: '',
  tags: '',
  stockStatus: 'in_stock',
  isFeatured: false,
  isNewArrival: true,
  isTrending: false,
  isActive: true,
  rentalAvailable: false,
  rentPerDay: '',
};

export default function ProductForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/categories/admin/all').then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    if (!editing) {
      setForm(EMPTY);
      return;
    }
    setLoading(true);
    api.get(`/products/admin/${id}`)
      .then((p) => setForm({
        ...EMPTY,
        ...p,
        category: p.category || '',
        mrp: p.mrp ?? '',
        rentPerDay: p.rentPerDay ?? '',
        tags: (p.tags || []).join(', '),
      }))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id, editing]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const setVal = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setSpec = (i, k, v) => setVal('specifications', form.specifications.map((s, j) => (j === i ? { ...s, [k]: v } : s)));

  async function submit(e, addAnother = false) {
    e.preventDefault();
    setError('');
    if (form.mrp !== '' && Number(form.mrp) < Number(form.price)) {
      setError('MRP should be greater than or equal to the selling price (leave it empty if there is no discount).');
      return;
    }
    setSaving(true);
    const body = { ...form, category: form.category || null };
    try {
      if (editing) await api.put(`/products/${id}`, body);
      else await api.post('/products', body);
      toast(editing ? 'Product updated' : 'Product added');
      if (addAnother) {
        setForm({ ...EMPTY, category: form.category });
        window.scrollTo(0, 0);
      } else navigate('/admin/products');
    } catch (err) {
      setError(err.message);
      window.scrollTo(0, 0);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loader />;
  const off = discountPct(Number(form.price), Number(form.mrp));

  return (
    <form onSubmit={submit}>
      <div className="admin-head">
        <div className="page-head">
          <Link to="/admin/products" className="icon-btn" aria-label="Back"><ChevronLeft size={22} /></Link>
          <h1>{editing ? 'Edit Product' : 'Add Product'}</h1>
        </div>
      </div>
      {error && <div className="alert">{error}</div>}

      <div className="form-grid">
        <div className="form-col">
          <section className="card form">
            <h3>Basic information</h3>
            <label><span className="label">Product name *</span>
              <input className="input" required maxLength={150} value={form.name} onChange={set('name')} placeholder="e.g. Brush Cutter 321R" />
            </label>
            <label><span className="label">Key highlight (shown under name)</span>
              <input className="input" maxLength={200} value={form.highlight} onChange={set('highlight')} placeholder="e.g. 25.4 cc (1.0 HP) 2-stroke petrol engine" />
            </label>
            <label><span className="label">Description</span>
              <textarea className="input" rows={6} maxLength={5000} value={form.description} onChange={set('description')} placeholder="Features, usage, what's in the box…" />
            </label>
            <div className="form-row">
              <label><span className="label">Category</span>
                <select className="input" value={form.category} onChange={set('category')}>
                  <option value="">— No category —</option>
                  <CategoryOptions categories={categories} />
                </select>
              </label>
              <label><span className="label">Brand</span>
                <input className="input" value={form.brand} onChange={set('brand')} placeholder="e.g. Husqvarna" />
              </label>
            </div>
            <div className="form-row">
              <label><span className="label">Model number</span>
                <input className="input" value={form.modelNumber} onChange={set('modelNumber')} />
              </label>
              <label><span className="label">Warranty</span>
                <input className="input" value={form.warranty} onChange={set('warranty')} placeholder="e.g. 1 year" />
              </label>
            </div>
          </section>

          <section className="card form">
            <h3>Pricing & stock</h3>
            <div className="form-row">
              <label><span className="label">Selling price (₹) *</span>
                <input className="input" type="number" min="0" step="0.01" required value={form.price} onChange={set('price')} />
              </label>
              <label><span className="label">MRP (₹) – optional, shows discount</span>
                <input className="input" type="number" min="0" step="0.01" value={form.mrp} onChange={set('mrp')} />
              </label>
            </div>
            {off > 0 && <p className="muted small">Shows as <strong>{off}% OFF</strong> · customer saves {formatPrice(form.mrp - form.price)}</p>}
            <label><span className="label">Stock status</span>
              <select className="input" value={form.stockStatus} onChange={set('stockStatus')}>
                {Object.entries(STOCK_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="check">
              <input type="checkbox" checked={form.rentalAvailable} onChange={set('rentalAvailable')} />
              <span>Available for rent</span>
            </label>
            {form.rentalAvailable && (
              <label><span className="label">Rent per day (₹)</span>
                <input className="input" type="number" min="0" value={form.rentPerDay} onChange={set('rentPerDay')} />
              </label>
            )}
          </section>

          <section className="card form">
            <div className="section-head">
              <h3>Specifications</h3>
              <button type="button" className="btn btn-light btn-sm" onClick={() => setVal('specifications', [...form.specifications, { key: '', value: '' }])}>
                <Plus size={16} /> Add row
              </button>
            </div>
            {form.specifications.length === 0 && <p className="muted small">e.g. Engine → 25.4 cc · Fuel tank → 0.5 L · Weight → 5 kg</p>}
            {form.specifications.map((s, i) => (
              <div key={i} className="spec-row">
                <input className="input" placeholder="Name" value={s.key} onChange={(e) => setSpec(i, 'key', e.target.value)} />
                <input className="input" placeholder="Value" value={s.value} onChange={(e) => setSpec(i, 'value', e.target.value)} />
                <button type="button" className="icon-btn danger" onClick={() => setVal('specifications', form.specifications.filter((_, j) => j !== i))} aria-label="Remove row">
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </section>
        </div>

        <div className="form-col">
          <section className="card form">
            <h3>Images</h3>
            <ImageUploader label="Main image" value={form.image} onChange={(v) => setVal('image', v)} />
            <GalleryUploader value={form.gallery} onChange={(v) => setVal('gallery', v)} />
          </section>

          <section className="card form">
            <h3>Visibility & highlights</h3>
            <label className="check"><input type="checkbox" checked={form.isActive} onChange={set('isActive')} /><span>Visible on website</span></label>
            <label className="check"><input type="checkbox" checked={form.isFeatured} onChange={set('isFeatured')} /><span>Featured on home page</span></label>
            <label className="check"><input type="checkbox" checked={form.isNewArrival} onChange={set('isNewArrival')} /><span>Show in New Arrivals</span></label>
            <label className="check"><input type="checkbox" checked={form.isTrending} onChange={set('isTrending')} /><span>Show in Trending</span></label>
            <label><span className="label">Search tags (comma separated)</span>
              <input className="input" value={form.tags} onChange={set('tags')} placeholder="grass cutter, trimmer, weeder" />
            </label>
          </section>

          <div className="form-actions">
            <button className="btn btn-primary" disabled={saving}><Save size={18} /> {saving ? 'Saving…' : editing ? 'Save changes' : 'Add product'}</button>
            {!editing && (
              <button type="button" className="btn btn-light" disabled={saving} onClick={(e) => e.currentTarget.form.reportValidity() && submit(e, true)}>Save & add another</button>
            )}
            <Link to="/admin/products" className="btn btn-ghost">Cancel</Link>
          </div>
        </div>
      </div>
    </form>
  );
}
