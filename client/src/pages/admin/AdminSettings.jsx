import { useEffect, useState } from 'react';
import { Plus, Trash2, Save, KeyRound } from 'lucide-react';
import { api } from '../../api';
import { useToast } from '../../context/ToastContext';
import { useStore } from '../../context/StoreContext';
import { ImageUploader } from '../../components/ImageUploader';
import Loader from '../../components/Loader';

function ChangePassword() {
  const toast = useToast();
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (f.newPassword !== f.confirm) return toast('New passwords do not match', 'error');
    setBusy(true);
    try {
      await api.post('/auth/change-password', f);
      toast('Password changed');
      setF({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
    return undefined;
  }

  return (
    <form className="card form" onSubmit={submit}>
      <h3><KeyRound size={18} /> Change password</h3>
      <input className="input" type="password" required placeholder="Current password" autoComplete="current-password" value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} />
      <input className="input" type="password" required minLength={6} placeholder="New password (min 6 characters)" autoComplete="new-password" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} />
      <input className="input" type="password" required placeholder="Confirm new password" autoComplete="new-password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} />
      <button className="btn btn-light" disabled={busy}>{busy ? 'Updating…' : 'Update password'}</button>
    </form>
  );
}

export default function AdminSettings() {
  const toast = useToast();
  const { loadSettings } = useStore();
  const [s, setS] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/settings').then(setS).catch((e) => toast(e.message, 'error'));
  }, [toast]);

  if (!s) return <Loader />;
  const set = (k) => (e) => setS({ ...s, [k]: e.target.value });
  const setBanner = (i, k, v) => setS({ ...s, banners: s.banners.map((b, j) => (j === i ? { ...b, [k]: v } : b)) });

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      setS(await api.put('/settings', s));
      await loadSettings();
      toast('Settings saved');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="admin-head"><h1>Settings</h1></div>
      <div className="form-grid">
        <form className="form-col" onSubmit={save}>
          <section className="card form">
            <h3>Business details</h3>
            <label><span className="label">Business name</span><input className="input" value={s.businessName} onChange={set('businessName')} /></label>
            <label><span className="label">Tagline</span><input className="input" value={s.tagline} onChange={set('tagline')} /></label>
            <div className="form-row">
              <label><span className="label">Phone</span><input className="input" type="tel" value={s.phone} onChange={set('phone')} placeholder="+91 98765 43210" /></label>
              <label><span className="label">WhatsApp number (with country code)</span><input className="input" value={s.whatsapp} onChange={set('whatsapp')} placeholder="919876543210" /></label>
            </div>
            <label><span className="label">Email</span><input className="input" type="email" value={s.email} onChange={set('email')} /></label>
            <label><span className="label">Address</span><textarea className="input" rows={2} value={s.address} onChange={set('address')} /></label>
            <div className="form-row">
              <label><span className="label">Business hours</span><input className="input" value={s.businessHours} onChange={set('businessHours')} /></label>
              <label><span className="label">Google Maps link</span><input className="input" value={s.mapUrl} onChange={set('mapUrl')} placeholder="https://maps.google.com/…" /></label>
            </div>
            <label><span className="label">Announcement bar (leave empty to hide)</span>
              <input className="input" value={s.announcement} onChange={set('announcement')} placeholder="e.g. Monsoon offer: 10% off on all water pumps!" />
            </label>
          </section>

          <section className="card form">
            <div className="section-head">
              <h3>Home page banners</h3>
              {s.banners.length < 8 && (
                <button type="button" className="btn btn-light btn-sm" onClick={() => setS({ ...s, banners: [...s.banners, { image: '', title: '', subtitle: '', link: '' }] })}>
                  <Plus size={16} /> Add banner
                </button>
              )}
            </div>
            {!s.banners.length && <p className="muted small">No banners — a default welcome banner is shown. Recommended size 1600×600.</p>}
            {s.banners.map((b, i) => (
              <div key={i} className="banner-edit">
                <ImageUploader label={`Banner ${i + 1}`} value={b.image} onChange={(v) => setBanner(i, 'image', v)} />
                <div className="form-row">
                  <input className="input" placeholder="Title (optional)" value={b.title} onChange={(e) => setBanner(i, 'title', e.target.value)} />
                  <input className="input" placeholder="Subtitle (optional)" value={b.subtitle} onChange={(e) => setBanner(i, 'subtitle', e.target.value)} />
                </div>
                <div className="spec-row">
                  <input className="input" placeholder="Link, e.g. /category/power-tools" value={b.link} onChange={(e) => setBanner(i, 'link', e.target.value)} />
                  <button type="button" className="icon-btn danger" onClick={() => setS({ ...s, banners: s.banners.filter((_, j) => j !== i) })} aria-label="Remove banner">
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </section>
          <div className="form-actions">
            <button className="btn btn-primary" disabled={saving}><Save size={18} /> {saving ? 'Saving…' : 'Save settings'}</button>
          </div>
        </form>
        <div className="form-col">
          <ChangePassword />
        </div>
      </div>
    </div>
  );
}
