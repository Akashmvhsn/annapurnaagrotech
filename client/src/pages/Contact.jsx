import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Phone, MessageCircle, Mail, MapPin, Clock, CheckCircle2 } from 'lucide-react';
import { api } from '../api';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { ENQUIRY_TYPES, waLink } from '../utils/format';

const PLACEHOLDERS = {
  suggestion: 'Which product / brand / model should we stock? Any budget?',
  service: 'Machine name, model and the problem you are facing',
  rental: 'Which machine, for how many days, and from which date?',
  quote: 'List the products and quantities you need',
  general: 'How can we help you?',
};

export default function Contact() {
  const [sp] = useSearchParams();
  const { settings } = useStore();
  const toast = useToast();
  const initialType = ENQUIRY_TYPES[sp.get('type')] ? sp.get('type') : 'general';
  const [form, setForm] = useState({
    type: initialType,
    name: '',
    phone: '',
    email: '',
    location: '',
    message: sp.get('product') ? `Looking for: ${sp.get('product')}` : '',
  });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  // Re-sync when the URL query changes while already on /contact
  // (e.g. clicking "Book service / repair" then "Suggest a product")
  const urlType = sp.get('type');
  const urlProduct = sp.get('product');
  useEffect(() => {
    setForm((f) => ({
      ...f,
      type: ENQUIRY_TYPES[urlType] ? urlType : 'general',
      message: urlProduct ? `Looking for: ${urlProduct}` : '',
    }));
    setDone(false);
  }, [urlType, urlProduct]);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const s = settings || {};

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/enquiries', form);
      setDone(true);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container">
      <h1 className="page-title">{form.type === 'suggestion' ? 'Suggest a Product' : form.type === 'service' ? 'Book Service / Repair' : 'Contact Us'}</h1>
      <div className="contact-layout">
        {done ? (
          <div className="card success-box">
            <CheckCircle2 size={40} />
            <h3>Thank you, {form.name}!</h3>
            <p>We have received your request and will contact you on {form.phone} shortly.</p>
          </div>
        ) : (
          <form className="card form" onSubmit={submit}>
            <label>
              <span className="label">I want to</span>
              <select className="input" value={form.type} onChange={set('type')}>
                {Object.entries(ENQUIRY_TYPES).filter(([k]) => k !== 'product').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <div className="form-row">
              <input className="input" required placeholder="Your name *" value={form.name} onChange={set('name')} />
              <input className="input" required type="tel" placeholder="Phone number *" value={form.phone} onChange={set('phone')} />
            </div>
            <div className="form-row">
              <input className="input" type="email" placeholder="Email (optional)" value={form.email} onChange={set('email')} />
              <input className="input" placeholder="Village / Town" value={form.location} onChange={set('location')} />
            </div>
            <textarea className="input" rows={5} required placeholder={PLACEHOLDERS[form.type]} value={form.message} onChange={set('message')} />
            <button className="btn btn-primary" disabled={busy}>{busy ? 'Sending…' : 'Submit'}</button>
          </form>
        )}

        <aside className="card contact-info">
          <h3>{s.businessName}</h3>
          {s.phone && <a href={`tel:${s.phone}`} className="contact-row"><Phone size={18} /> {s.phone}</a>}
          {s.whatsapp && <a href={waLink(s.whatsapp)} target="_blank" rel="noreferrer" className="contact-row"><MessageCircle size={18} /> Chat on WhatsApp</a>}
          {s.email && <a href={`mailto:${s.email}`} className="contact-row"><Mail size={18} /> {s.email}</a>}
          {s.address && <p className="contact-row"><MapPin size={18} /> {s.address}</p>}
          {s.businessHours && <p className="contact-row"><Clock size={18} /> {s.businessHours}</p>}
          {s.mapUrl && <a href={s.mapUrl} target="_blank" rel="noreferrer" className="btn btn-light">Open in Google Maps</a>}
        </aside>
      </div>
    </div>
  );
}
