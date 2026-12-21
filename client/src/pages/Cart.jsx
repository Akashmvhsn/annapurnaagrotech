import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Trash2, CheckCircle2 } from 'lucide-react';
import { api } from '../api';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import SmartImage from '../components/SmartImage';
import { QtyStepper } from '../components/ProductCard';
import { EmptyState } from '../components/Loader';
import { formatPrice, waLink } from '../utils/format';

export default function Cart() {
  const { cart, cartTotal, setQty, replaceCart, clearCart, settings } = useStore();
  const toast = useToast();
  const [form, setForm] = useState({ name: '', phone: '', location: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  // Refresh prices / drop products that were removed by the admin
  const ids = cart.map((i) => i._id).join(',');
  useEffect(() => {
    if (!ids) return;
    api.get(`/products?ids=${ids}&limit=100`).then((r) => {
      const map = new Map(r.items.map((p) => [p._id, p]));
      if (ids.split(',').some((id) => !map.has(id))) toast('Some items are no longer available and were removed', 'error');
      replaceCart((c) =>
        c.filter((i) => map.has(i._id)).map((i) => {
          const p = map.get(i._id);
          return { ...i, name: p.name, slug: p.slug, price: p.price, image: p.image, highlight: p.highlight };
        })
      );
    }).catch(() => {});
    // run once per set of ids
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lines = cart.map((i) => `• ${i.name} × ${i.qty} – ${formatPrice(i.price * i.qty)}`).join('\n');
  const waText = `Hello ${settings?.businessName || ''}, I would like a quote for:\n${lines}\n\nEstimated total: ${formatPrice(cartTotal)}${form.name ? `\nName: ${form.name}` : ''}${form.location ? `\nLocation: ${form.location}` : ''}`;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/enquiries', { ...form, type: 'quote', items: cart.map((i) => ({ product: i._id, qty: i.qty })) });
      setDone({ waText });
      clearCart();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="container">
        <EmptyState icon={CheckCircle2} title="Quote request sent!" text="Our team will call you shortly with the best price.">
          <div className="row-gap">
            {settings?.whatsapp && (
              <a className="btn btn-wa" href={waLink(settings.whatsapp, done.waText)} target="_blank" rel="noreferrer">Also send on WhatsApp</a>
            )}
            <Link to="/" className="btn btn-light">Continue browsing</Link>
          </div>
        </EmptyState>
      </div>
    );
  }

  if (!cart.length) {
    return (
      <div className="container">
        <EmptyState icon={ShoppingCart} title="Your enquiry cart is empty" text="Add products to get a combined quotation.">
          <Link to="/categories" className="btn btn-primary">Browse categories</Link>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="container">
      <h1 className="page-title">Enquiry Cart</h1>
      <p className="muted">No payment needed — send us your list and we'll get back with the best price & availability.</p>
      <div className="cart-layout">
        <div className="cart-items">
          {cart.map((i) => (
            <div key={i._id} className="cart-item card">
              <Link to={`/product/${i.slug}`} className="cart-img"><SmartImage src={i.image} alt={i.name} iconSize={28} /></Link>
              <div className="cart-info">
                <Link to={`/product/${i.slug}`} className="pcard-name">{i.name}</Link>
                {i.highlight && <p className="pcard-highlight">{i.highlight}</p>}
                <div className="cart-row">
                  <QtyStepper small qty={i.qty} onChange={(n) => setQty(i._id, n)} />
                  <strong>{formatPrice(i.price * i.qty)}</strong>
                  <button className="icon-btn danger" onClick={() => setQty(i._id, 0)} aria-label="Remove"><Trash2 size={18} /></button>
                </div>
              </div>
            </div>
          ))}
          <div className="cart-total card">
            <span>Estimated total</span>
            <strong>{formatPrice(cartTotal)}</strong>
          </div>
        </div>

        <form className="card form" onSubmit={submit}>
          <h3>Your details</h3>
          <input className="input" required placeholder="Your name *" value={form.name} onChange={set('name')} />
          <input className="input" required type="tel" placeholder="Phone number *" value={form.phone} onChange={set('phone')} />
          <input className="input" placeholder="Village / Town / District" value={form.location} onChange={set('location')} />
          <textarea className="input" rows={3} placeholder="Anything else? (delivery, EMI, dealer pricing…)" value={form.message} onChange={set('message')} />
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Sending…' : 'Request Quote'}</button>
          {settings?.whatsapp && (
            <a className="btn btn-wa" href={waLink(settings.whatsapp, waText)} target="_blank" rel="noreferrer">Send list on WhatsApp</a>
          )}
        </form>
      </div>
    </div>
  );
}
