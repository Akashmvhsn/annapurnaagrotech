import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Menu, X, ShoppingCart, Star, Search, Phone, MessageCircle, MapPin, Clock, Mail, Home, LayoutGrid, Percent, CalendarClock, Send,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPrice, waLink } from '../utils/format';

function Header() {
  const { settings, cartCount, favorites } = useStore();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);

  const links = [
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/categories', label: 'Categories', icon: LayoutGrid },
    { to: '/products?flag=offers', label: 'Offers', icon: Percent },
    { to: '/products?flag=rental', label: 'Rentals', icon: CalendarClock },
    { to: '/favorites', label: 'Favourites', icon: Star },
    { to: '/contact', label: 'Contact', icon: Send },
  ];

  return (
    <>
      <header className="header">
        <div className="container header-inner">
          <button className="icon-btn hide-desktop" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={24} /></button>
          <Link to="/" className="brand">{settings?.businessName || 'Annapoorneshwari Agro Tech'}</Link>
          <nav className="nav-desktop">
            {links.map((l) => (
              <NavLink key={l.label} to={l.to} end={l.end}>{l.label}</NavLink>
            ))}
          </nav>
          <div className="header-actions">
            <Link to="/products" className="icon-btn" aria-label="Search"><Search size={22} /></Link>
            <Link to="/favorites" className="icon-btn hide-mobile" aria-label="Favourites">
              <Star size={22} />
              {favorites.length > 0 && <span className="count-badge">{favorites.length}</span>}
            </Link>
            <Link to="/cart" className="icon-btn" aria-label="Enquiry cart">
              <ShoppingCart size={24} />
              <span className="count-badge">{cartCount}</span>
            </Link>
          </div>
        </div>
      </header>
      {settings?.announcement && <div className="announcement">{settings.announcement}</div>}

      <div className={`drawer-backdrop ${open ? 'open' : ''}`} onClick={() => setOpen(false)} />
      <aside className={`drawer ${open ? 'open' : ''}`} aria-hidden={!open}>
        <div className="drawer-head">
          <strong>{settings?.businessName || 'Menu'}</strong>
          <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Close menu"><X size={22} /></button>
        </div>
        {links.map((l) => (
          <NavLink key={l.label} to={l.to} end={l.end} className="drawer-link">
            <l.icon size={20} /> {l.label}
          </NavLink>
        ))}
        {settings?.phone && (
          <a className="drawer-link" href={`tel:${settings.phone}`}><Phone size={20} /> Call {settings.phone}</a>
        )}
      </aside>
    </>
  );
}

function Footer() {
  const { settings, mainCategories: categories } = useStore();
  const s = settings || {};
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <h4>{s.businessName || 'Annapoorneshwari Agro Tech'}</h4>
          <p>{s.tagline}</p>
          {s.address && <p className="footer-row"><MapPin size={16} /> {s.address}</p>}
          {s.businessHours && <p className="footer-row"><Clock size={16} /> {s.businessHours}</p>}
        </div>
        <div>
          <h4>Categories</h4>
          <ul>
            {categories.slice(0, 6).map((c) => (
              <li key={c._id}><Link to={`/category/${c.slug}`}>{c.name}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h4>Contact</h4>
          <ul>
            {s.phone && <li className="footer-row"><Phone size={16} /> <a href={`tel:${s.phone}`}>{s.phone}</a></li>}
            {s.whatsapp && <li className="footer-row"><MessageCircle size={16} /> <a href={waLink(s.whatsapp)} target="_blank" rel="noreferrer">WhatsApp us</a></li>}
            {s.email && <li className="footer-row"><Mail size={16} /> <a href={`mailto:${s.email}`}>{s.email}</a></li>}
            <li><Link to="/contact?type=service">Book service / repair</Link></li>
            <li><Link to="/contact?type=suggestion">Suggest a product</Link></li>
          </ul>
        </div>
      </div>
      <div className="footer-bottom container">
        <span>© {new Date().getFullYear()} {s.businessName || 'Annapoorneshwari Agro Tech'}. All rights reserved.</span>
        <Link to="/login">Admin</Link>
      </div>
    </footer>
  );
}

function CartBar() {
  const { cartCount, cartTotal } = useStore();
  const { pathname } = useLocation();
  if (!cartCount || pathname === '/cart') return null;
  return (
    <div className="cartbar">
      <div className="container cartbar-inner">
        <span>Total: <strong>{formatPrice(cartTotal)}</strong> · {cartCount} item{cartCount > 1 ? 's' : ''}</span>
        <Link to="/cart" className="btn btn-primary btn-sm"><ShoppingCart size={16} /> View Cart</Link>
      </div>
    </div>
  );
}

function WhatsAppFab() {
  const { settings, cartCount } = useStore();
  if (!settings?.whatsapp) return null;
  return (
    <a
      className={`wa-fab ${cartCount ? 'raised' : ''}`}
      href={waLink(settings.whatsapp, `Hello ${settings.businessName}, I have an enquiry.`)}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat on WhatsApp"
    >
      <svg viewBox="0 0 32 32" width="30" height="30" fill="currentColor" aria-hidden="true">
        <path d="M16.04 3C9.4 3 4 8.36 4 14.97c0 2.11.56 4.17 1.62 5.99L4 29l8.25-1.6a12.1 12.1 0 0 0 3.79.6C22.67 28 28 22.64 28 16.03 28 8.36 22.67 3 16.04 3Zm0 22.9c-1.2 0-2.4-.2-3.53-.6l-.25-.09-4.9.95.98-4.67-.16-.26a9.86 9.86 0 0 1-1.52-5.26c0-5.48 4.5-9.93 10.02-9.93 5.5 0 9.85 4.45 9.85 9.99 0 5.47-4.42 9.87-9.85 9.87Zm5.45-7.4c-.3-.15-1.77-.87-2.04-.97-.28-.1-.48-.15-.68.15-.2.3-.78.97-.96 1.17-.18.2-.35.22-.65.07a8.1 8.1 0 0 1-2.4-1.48 9.1 9.1 0 0 1-1.66-2.07c-.17-.3 0-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.62-.92-2.22-.25-.58-.5-.5-.68-.5h-.58c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.48.71.31 1.27.5 1.7.63.72.23 1.37.2 1.88.12.58-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.18-1.42-.08-.13-.28-.2-.58-.35Z" />
      </svg>
    </a>
  );
}

export default function PublicLayout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className="site">
      <Header />
      <main className="main">
        <Outlet />
      </main>
      <Footer />
      <CartBar />
      <WhatsAppFab />
    </div>
  );
}
