import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Package, PlusCircle, FolderTree, Inbox, Settings, LogOut, Menu, X, ExternalLink } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package, end: true },
  { to: '/admin/products/new', label: 'Add Product', icon: PlusCircle },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/enquiries', label: 'Enquiries', icon: Inbox },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout() {
  const { admin, logout } = useAuth();
  const { settings } = useStore();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="admin">
      <aside className={`admin-side ${open ? 'open' : ''}`}>
        <div className="admin-brand">
          <span>{settings?.businessName || 'Annapoorneshwari Agro Tech'} </span>
          <small>Admin</small>
          <button className="icon-btn hide-desktop" onClick={() => setOpen(false)} aria-label="Close menu"><X size={20} /></button>
        </div>
        <nav>
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className="admin-link">
              <n.icon size={18} /> {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="admin-side-foot">
          <Link to="/" target="_blank" className="admin-link"><ExternalLink size={18} /> View website</Link>
          <button
            className="admin-link"
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            <LogOut size={18} /> Log out
          </button>
        </div>
      </aside>
      <div className={`drawer-backdrop ${open ? 'open' : ''}`} onClick={() => setOpen(false)} />
      <div className="admin-main">
        <header className="admin-top">
          <button className="icon-btn hide-desktop" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={22} /></button>
          <span className="muted">Signed in as <strong>{admin?.email}</strong></span>
        </header>
        <div className="admin-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
