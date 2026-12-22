import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ChevronLeft, Star, Share2, Phone, ShoppingCart, ShieldCheck, CalendarClock, Calculator, PackageX, Tag,
} from 'lucide-react';
import { api } from '../api';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import SmartImage from '../components/SmartImage';
import { ProductGrid, QtyStepper } from '../components/ProductCard';
import Loader, { EmptyState } from '../components/Loader';
import { formatPrice, discountPct, STOCK_LABELS, waLink } from '../utils/format';

function EmiCalculator({ price }) {
  const [months, setMonths] = useState(12);
  const [rate, setRate] = useState(12);
  const [down, setDown] = useState(Math.round(price * 0.2));
  const principal = Math.max(price - (Number(down) || 0), 0);
  const r = (Number(rate) || 0) / 12 / 100;
  const emi = r ? (principal * r * (1 + r) ** months) / ((1 + r) ** months - 1) : principal / months;

  return (
    <details className="card emi">
      <summary><Calculator size={18} /> EMI calculator</summary>
      <div className="emi-grid">
        <label><span className="label">Down payment (₹)</span>
          <input className="input" type="number" min="0" max={price} value={down} onChange={(e) => setDown(e.target.value)} />
        </label>
        <label><span className="label">Interest (% / year)</span>
          <input className="input" type="number" min="0" step="0.5" value={rate} onChange={(e) => setRate(e.target.value)} />
        </label>
        <label><span className="label">Tenure</span>
          <select className="input" value={months} onChange={(e) => setMonths(Number(e.target.value))}>
            {[3, 6, 9, 12, 18, 24, 36].map((m) => <option key={m} value={m}>{m} months</option>)}
          </select>
        </label>
      </div>
      <p className="emi-result">≈ <strong>{formatPrice(Math.round(emi))}</strong> / month for {months} months</p>
      <small className="muted">Indicative only. Final EMI depends on the finance partner's approval.</small>
    </details>
  );
}

function QuickEnquiry({ product }) {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', phone: '', location: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/enquiries', {
        ...form,
        type: product.rentalAvailable && /rent/i.test(form.message) ? 'rental' : 'product',
        items: [{ product: product._id, qty: 1 }],
      });
      setDone(true);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  if (done) return <div className="card success-box">Thank you! We have received your enquiry and will call you back shortly.</div>;
  return (
    <form className="card form" onSubmit={submit}>
      <h3>Ask about this product</h3>
      <div className="form-row">
        <input className="input" required placeholder="Your name *" value={form.name} onChange={set('name')} />
        <input className="input" required type="tel" placeholder="Phone number *" value={form.phone} onChange={set('phone')} />
      </div>
      <input className="input" placeholder="Village / Town" value={form.location} onChange={set('location')} />
      <textarea className="input" rows={3} placeholder="Your question (price, availability, rental, demo…)" value={form.message} onChange={set('message')} />
      <button className="btn btn-primary" disabled={busy}>{busy ? 'Sending…' : 'Send Enquiry'}</button>
    </form>
  );
}

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { settings, addToCart, qtyInCart, setQty, isFavorite, toggleFavorite, addRecent } = useStore();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [active, setActive] = useState(0);

  useEffect(() => {
    let alive = true;
    setData(null);
    setError('');
    setActive(0);
    api.get(`/products/${encodeURIComponent(slug)}`)
      .then((r) => {
        if (!alive) return;
        setData(r);
        addRecent(r.product._id);
      })
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const images = useMemo(() => (data ? [data.product.image, ...(data.product.gallery || [])].filter(Boolean) : []), [data]);

  if (error) {
    return (
      <div className="container">
        <EmptyState icon={PackageX} title="Product not available" text="This product may have been removed.">
          <Link to="/products" className="btn btn-primary">Browse products</Link>
        </EmptyState>
      </div>
    );
  }
  if (!data) return <Loader full />;

  const p = data.product;
  const qty = qtyInCart(p._id);
  const off = discountPct(p.price, p.mrp);
  const fav = isFavorite(p._id);
  const pageUrl = window.location.href;
  const waText = `Hello ${settings?.businessName || ''}, I'm interested in *${p.name}* (${formatPrice(p.price)}).\n${pageUrl}`;

  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: p.name, text: `${p.name} – ${formatPrice(p.price)}`, url: pageUrl });
      else {
        await navigator.clipboard.writeText(pageUrl);
        toast('Link copied');
      }
    } catch {
      /* user cancelled */
    }
  }

  return (
    <div className="container">
      <div className="page-head">
        <button className="icon-btn" onClick={() => navigate(-1)} aria-label="Back"><ChevronLeft size={22} /></button>
        <nav className="crumbs">
          <Link to="/">Home</Link> /{' '}
          {p.category?.parent && <><Link to={`/category/${p.category.parent.slug}`}>{p.category.parent.name}</Link> /{' '}</>}
          {p.category ? <Link to={`/category/${p.category.slug}`}>{p.category.name}</Link> : <Link to="/products">Products</Link>}
        </nav>
      </div>

      <div className="detail">
        <div className="detail-media">
          <div className="detail-main-img">
            <SmartImage src={images[active]} alt={p.name} iconSize={80} />
            {off > 0 && <span className="badge badge-offer">{off}% OFF</span>}
          </div>
          {images.length > 1 && (
            <div className="thumbs">
              {images.map((src, i) => (
                <button key={src + i} className={i === active ? 'active' : ''} onClick={() => setActive(i)} aria-label={`Photo ${i + 1}`}>
                  <SmartImage src={src} alt="" iconSize={18} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="detail-info">
          <div className="detail-title-row">
            <h1>{p.name}</h1>
            <div className="detail-icons">
              <button className={`fav-btn static ${fav ? 'active' : ''}`} onClick={() => toggleFavorite(p._id)} aria-label="Favourite">
                <Star size={20} fill={fav ? 'currentColor' : 'none'} />
              </button>
              <button className="fav-btn static" onClick={share} aria-label="Share"><Share2 size={20} /></button>
            </div>
          </div>
          {(p.brand || p.modelNumber) && (
            <p className="muted">{[p.brand && `Brand: ${p.brand}`, p.modelNumber && `Model: ${p.modelNumber}`].filter(Boolean).join(' · ')}</p>
          )}
          {p.highlight && <p className="pcard-highlight lg">{p.highlight}</p>}

          <div className="detail-price">
            <strong>{formatPrice(p.price)}</strong>
            {off > 0 && (
              <>
                <s>{formatPrice(p.mrp)}</s>
                <span className="save">Save {formatPrice(p.mrp - p.price)}</span>
              </>
            )}
          </div>
          <small className="muted">Inclusive of all taxes · Final price may vary by location</small>

          <div className="pcard-tags spaced">
            <span className={`chip chip-${p.stockStatus}`}>{STOCK_LABELS[p.stockStatus]}</span>
            {p.rentalAvailable && (
              <span className="chip chip-rent"><CalendarClock size={12} /> Rent {p.rentPerDay ? `${formatPrice(p.rentPerDay)}/day` : 'available'}</span>
            )}
            {p.warranty && <span className="chip chip-plain"><ShieldCheck size={12} /> {p.warranty}</span>}
          </div>

          <div className="detail-actions">
            {qty > 0 ? (
              <>
                <QtyStepper qty={qty} onChange={(n) => setQty(p._id, n)} />
                <Link to="/cart" className="btn btn-primary"><ShoppingCart size={18} /> Go to Cart</Link>
              </>
            ) : (
              <button className="btn btn-primary" onClick={() => { addToCart(p); toast('Added to enquiry cart'); }}>
                <ShoppingCart size={18} /> Add to Enquiry Cart
              </button>
            )}
            {settings?.whatsapp && (
              <a className="btn btn-wa" href={waLink(settings.whatsapp, waText)} target="_blank" rel="noreferrer">WhatsApp</a>
            )}
            {settings?.phone && (
              <a className="btn btn-light" href={`tel:${settings.phone}`}><Phone size={18} /> Call</a>
            )}
          </div>

          <EmiCalculator key={p._id} price={p.price} />

          {p.description && (
            <section className="detail-section">
              <h2>Description</h2>
              <p className="prewrap">{p.description}</p>
            </section>
          )}

          {p.specifications?.length > 0 && (
            <section className="detail-section">
              <h2>Specifications</h2>
              <table className="spec-table">
                <tbody>
                  {p.specifications.map((s, i) => (
                    <tr key={i}><th>{s.key}</th><td>{s.value}</td></tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {p.tags?.length > 0 && (
            <div className="pcard-tags spaced">
              {p.tags.map((t) => (
                <Link key={t} to={`/products?q=${encodeURIComponent(t)}`} className="chip chip-plain"><Tag size={12} /> {t}</Link>
              ))}
            </div>
          )}

          <QuickEnquiry product={p} />
        </div>
      </div>

      {data.related.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>Similar Products</h2></div>
          <ProductGrid items={data.related} />
        </section>
      )}
    </div>
  );
}
