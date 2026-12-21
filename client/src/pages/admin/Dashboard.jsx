import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, EyeOff, Trash2, PackageX, FolderTree, Inbox, PlusCircle, TrendingUp, MessageSquare } from 'lucide-react';
import { api } from '../../api';
import Loader from '../../components/Loader';
import SmartImage from '../../components/SmartImage';
import { ENQUIRY_TYPES, formatPrice, timeAgo } from '../../utils/format';

function Stat({ icon: Icon, label, value, to, tone = '' }) {
  return (
    <Link to={to} className={`stat card ${tone}`}>
      <Icon size={22} />
      <div>
        <strong>{value}</strong>
        <span>{label}</span>
      </div>
    </Link>
  );
}

export default function Dashboard() {
  const [s, setS] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api.get('/stats').then(setS).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="alert">{error}</div>;
  if (!s) return <Loader />;

  return (
    <div>
      <div className="admin-head">
        <h1>Dashboard</h1>
        <Link to="/admin/products/new" className="btn btn-primary"><PlusCircle size={18} /> Add Product</Link>
      </div>

      <div className="stats">
        <Stat icon={Package} label="Live products" value={s.activeProducts} to="/admin/products" />
        <Stat icon={EyeOff} label="Hidden products" value={s.hiddenProducts} to="/admin/products?status=hidden" />
        <Stat icon={PackageX} label="Out of stock" value={s.outOfStock} to="/admin/products?stock=out_of_stock" tone="warn" />
        <Stat icon={Trash2} label="In trash" value={s.deletedProducts} to="/admin/products?status=deleted" />
        <Stat icon={FolderTree} label="Categories" value={s.categories} to="/admin/categories" />
        <Stat icon={Inbox} label="New enquiries" value={s.newEnquiries} to="/admin/enquiries?status=new" tone="accent" />
        <Stat icon={MessageSquare} label="Enquiries this week" value={s.enquiriesThisWeek} to="/admin/enquiries" />
      </div>

      <div className="dash-grid">
        <section className="card">
          <div className="section-head"><h2>Latest enquiries</h2><Link to="/admin/enquiries">View all</Link></div>
          {s.recentEnquiries.length ? (
            <ul className="list">
              {s.recentEnquiries.map((e) => (
                <li key={e._id}>
                  <div>
                    <strong>{e.name}</strong> <span className={`pill pill-${e.status}`}>{e.status}</span>
                    <div className="muted small">{ENQUIRY_TYPES[e.type]} · {e.phone}{e.items?.length ? ` · ${e.items.length} item(s)` : ''}</div>
                  </div>
                  <span className="muted small">{timeAgo(e.createdAt)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="muted">No enquiries yet.</p>}
        </section>

        <section className="card">
          <div className="section-head"><h2><TrendingUp size={18} /> Most viewed</h2></div>
          {s.topViewed.length ? (
            <ul className="list">
              {s.topViewed.map((p) => (
                <li key={p._id}>
                  <div className="list-prod">
                    <SmartImage src={p.image} alt="" iconSize={16} />
                    <Link to={`/admin/products/${p._id}/edit`}>{p.name}</Link>
                  </div>
                  <span className="muted small">{p.views} views</span>
                </li>
              ))}
            </ul>
          ) : <p className="muted">No data yet.</p>}
        </section>

        <section className="card">
          <div className="section-head"><h2><Inbox size={18} /> Most enquired</h2></div>
          {s.topEnquired.length ? (
            <ul className="list">
              {s.topEnquired.map((p) => (
                <li key={p._id}>
                  <div className="list-prod">
                    <SmartImage src={p.image} alt="" iconSize={16} />
                    <Link to={`/admin/products/${p._id}/edit`}>{p.name}</Link>
                  </div>
                  <span className="muted small">{p.enquiryCount} · {formatPrice(p.price)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="muted">No product enquiries yet.</p>}
        </section>
      </div>
    </div>
  );
}
