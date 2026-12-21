import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Phone, MessageCircle, Trash2, RotateCcw, Download, Inbox, MapPin, Search } from 'lucide-react';
import { api } from '../../api';
import { useToast } from '../../context/ToastContext';
import Loader, { EmptyState, Pagination } from '../../components/Loader';
import { ENQUIRY_TYPES, formatDate, formatPrice, waLink, downloadCsv } from '../../utils/format';

function EnquiryCard({ e, onChanged, deleted }) {
  const toast = useToast();
  const [notes, setNotes] = useState(e.adminNotes || '');
  const total = e.items.reduce((s, i) => s + (i.price || 0) * i.qty, 0);
  const phoneDigits = e.phone.replace(/\D/g, '');
  const wa = phoneDigits.length === 10 ? `91${phoneDigits}` : phoneDigits;

  async function patch(body, msg) {
    try {
      await api.patch(`/enquiries/${e._id}`, body);
      toast(msg);
      onChanged();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  return (
    <article className={`card enq enq-${e.status}`}>
      <div className="enq-head">
        <div>
          <strong>{e.name}</strong> <span className="pill">{ENQUIRY_TYPES[e.type]}</span>
          <div className="muted small">{formatDate(e.createdAt)}</div>
        </div>
        {!deleted && (
          <select className="input input-sm" value={e.status} onChange={(ev) => patch({ status: ev.target.value }, 'Status updated')}>
            <option value="new">New</option>
            <option value="contacted">Contacted</option>
            <option value="closed">Closed</option>
          </select>
        )}
      </div>

      <div className="enq-contact">
        <a href={`tel:${e.phone}`} className="btn btn-light btn-sm"><Phone size={16} /> {e.phone}</a>
        <a href={waLink(wa, `Hello ${e.name}, thank you for your enquiry.`)} target="_blank" rel="noreferrer" className="btn btn-wa btn-sm"><MessageCircle size={16} /> WhatsApp</a>
        {e.email && <a href={`mailto:${e.email}`} className="muted small">{e.email}</a>}
        {e.location && <span className="muted small"><MapPin size={14} /> {e.location}</span>}
      </div>

      {e.message && <p className="prewrap enq-msg">{e.message}</p>}

      {e.items.length > 0 && (
        <table className="table table-compact">
          <tbody>
            {e.items.map((i, k) => (
              <tr key={k}><td>{i.name}</td><td>× {i.qty}</td><td className="right">{formatPrice(i.price * i.qty)}</td></tr>
            ))}
            <tr><th colSpan={2}>Estimated total</th><th className="right">{formatPrice(total)}</th></tr>
          </tbody>
        </table>
      )}

      <div className="enq-foot">
        {!deleted && (
          <textarea
            className="input"
            rows={1}
            placeholder="Private notes (saved when you click outside)"
            value={notes}
            onChange={(ev) => setNotes(ev.target.value)}
            onBlur={() => notes !== (e.adminNotes || '') && patch({ adminNotes: notes }, 'Notes saved')}
          />
        )}
        {deleted ? (
          <button className="btn btn-light btn-sm" onClick={() => api.patch(`/enquiries/${e._id}/restore`).then(() => { toast('Restored'); onChanged(); })}>
            <RotateCcw size={16} /> Restore
          </button>
        ) : (
          <button
            className="icon-btn danger"
            title="Move to trash"
            onClick={() => window.confirm('Move this enquiry to trash?') && api.del(`/enquiries/${e._id}`).then(() => { toast('Moved to trash'); onChanged(); }).catch((err) => toast(err.message, 'error'))}
          >
            <Trash2 size={18} />
          </button>
        )}
      </div>
    </article>
  );
}

export default function AdminEnquiries() {
  const [sp, setSp] = useSearchParams();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [reload, setReload] = useState(0);
  const [q, setQ] = useState(sp.get('q') || '');
  const spKey = sp.toString();
  const deleted = sp.get('deleted') === 'true';

  useEffect(() => {
    setData(null);
    api.get(`/enquiries?${spKey}`).then(setData).catch((e) => toast(e.message, 'error'));
  }, [spKey, reload, toast]);

  const update = (key, value) => {
    const next = new URLSearchParams(sp);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSp(next);
  };

  function exportCsv() {
    const rows = [['Date', 'Type', 'Status', 'Name', 'Phone', 'Email', 'Location', 'Message', 'Items', 'Estimated total', 'Notes']];
    data.items.forEach((e) => rows.push([
      formatDate(e.createdAt), ENQUIRY_TYPES[e.type], e.status, e.name, e.phone, e.email, e.location, e.message,
      e.items.map((i) => `${i.name} x${i.qty}`).join('; '),
      e.items.reduce((s, i) => s + i.price * i.qty, 0),
      e.adminNotes,
    ]));
    downloadCsv(`enquiries-${new Date().toISOString().slice(0, 10)}.csv`, rows);
  }

  return (
    <div>
      <div className="admin-head">
        <h1>Enquiries</h1>
        {data?.items.length > 0 && <button className="btn btn-light" onClick={exportCsv}><Download size={18} /> Export CSV</button>}
      </div>

      <div className="seg">
        {[['', 'All'], ['new', 'New'], ['contacted', 'Contacted'], ['closed', 'Closed']].map(([k, v]) => (
          <button key={v} className={!deleted && (sp.get('status') || '') === k ? 'active' : ''} onClick={() => setSp(k ? { status: k } : {})}>{v}</button>
        ))}
        <button className={deleted ? 'active' : ''} onClick={() => setSp({ deleted: 'true' })}>Trash</button>
      </div>

      <div className="admin-filters">
        <form className="input-icon" onSubmit={(ev) => { ev.preventDefault(); update('q', q.trim()); }}>
          <input className="input" placeholder="Search name, phone, product…" value={q} onChange={(ev) => setQ(ev.target.value)} />
          <button aria-label="Search"><Search size={18} /></button>
        </form>
        <select className="input" value={sp.get('type') || ''} onChange={(ev) => update('type', ev.target.value)}>
          <option value="">All types</option>
          {Object.entries(ENQUIRY_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {!data ? <Loader /> : !data.items.length ? (
        <EmptyState icon={Inbox} title="No enquiries" text="Customer enquiries, quote requests and suggestions appear here." />
      ) : (
        <>
          <p className="muted small">{data.total} enquiry(s)</p>
          <div className="enq-list">
            {data.items.map((e) => <EnquiryCard key={e._id + e.updatedAt} e={e} deleted={deleted} onChanged={() => setReload((r) => r + 1)} />)}
          </div>
          <Pagination page={data.page} pages={data.pages} onChange={(p) => update('page', String(p))} />
        </>
      )}
    </div>
  );
}
