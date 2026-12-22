import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronRight, Gift, Flame, Percent, Megaphone, PackagePlus, CalendarClock, Wrench, ShieldCheck, BadgeCheck, Truck, IndianRupee,
} from 'lucide-react';
import { api, imgUrl } from '../api';
import { useStore } from '../context/StoreContext';
import SearchBar from '../components/SearchBar';
import CategoryCard from '../components/CategoryCard';
import { ProductGrid } from '../components/ProductCard';
import Loader, { EmptyState } from '../components/Loader';

function Hero() {
  const { settings } = useStore();
  const banners = settings?.banners?.filter((b) => b.image) || [];
  const [i, setI] = useState(0);

  useEffect(() => {
    if (banners.length < 2) return undefined;
    const t = setInterval(() => setI((x) => (x + 1) % banners.length), 5000);
    return () => clearInterval(t);
  }, [banners.length]);

  if (!banners.length) {
    return (
      <section className="hero hero-default">
        <div>
          <span className="hero-kicker">New arrivals every week</span>
          <h1>{settings?.businessName || 'Annapoorneshwari Agro Tech'}</h1>
          <p>{settings?.tagline || 'Quality agricultural machinery, parts & service'}</p>
          <div className="hero-cta">
            <Link to="/categories" className="btn btn-yellow">Browse Categories</Link>
            <Link to="/contact?type=quote" className="btn btn-outline-light">Get a Quote</Link>
          </div>
        </div>
      </section>
    );
  }

  const b = banners[i % banners.length];
  const Wrapper = b.link ? Link : 'div';
  return (
    <section className="hero hero-banner">
      <Wrapper {...(b.link ? { to: b.link } : {})} className="hero-slide">
        <img src={imgUrl(b.image)} alt={b.title || 'Banner'} />
        {(b.title || b.subtitle) && (
          <div className="hero-caption">
            {b.title && <h2>{b.title}</h2>}
            {b.subtitle && <p>{b.subtitle}</p>}
          </div>
        )}
      </Wrapper>
      {banners.length > 1 && (
        <div className="hero-dots">
          {banners.map((_, k) => (
            <button key={k} className={k === i ? 'active' : ''} onClick={() => setI(k)} aria-label={`Slide ${k + 1}`} />
          ))}
        </div>
      )}
    </section>
  );
}

const TABS = [
  { key: 'new', label: 'New Arrivals', icon: Gift },
  { key: 'trending', label: 'Trending', icon: Flame },
  { key: 'offers', label: 'Offers', icon: Percent },
];

function useProducts(query) {
  const [items, setItems] = useState(null);
  useEffect(() => {
    let alive = true;
    setItems(null);
    api.get(`/products?${query}`).then((r) => alive && setItems(r.items)).catch(() => alive && setItems([]));
    return () => {
      alive = false;
    };
  }, [query]);
  return items;
}

function RecentlyViewed() {
  const { recent } = useStore();
  const ids = recent.slice(0, 8).join(',');
  const [items, setItems] = useState([]);
  useEffect(() => {
    if (!ids) return;
    api.get(`/products?ids=${ids}&limit=8`).then((r) => {
      const order = ids.split(',');
      setItems(r.items.sort((a, b) => order.indexOf(a._id) - order.indexOf(b._id)));
    }).catch(() => {});
  }, [ids]);
  if (!ids || !items.length) return null;
  return (
    <section className="section">
      <div className="section-head"><h2>Recently Viewed</h2></div>
      <ProductGrid items={items} />
    </section>
  );
}

export default function Home() {
  const { mainCategories: categories } = useStore();
  const [tab, setTab] = useState('new');
  const tabItems = useProducts(`flag=${tab}&limit=8`);
  const featured = useProducts('flag=featured&limit=8');

  return (
    <div className="container home">
      <Hero />
      <SearchBar />

      <div className="tabs-strip">
        {TABS.map((t) => (
          <button key={t.key} className={tab === t.key ? 'active' : ''} onClick={() => setTab(t.key)}>
            <t.icon size={18} /> {t.label}
          </button>
        ))}
      </div>

      <section className="section">
        <div className="section-head">
          <h2>Shop by Category</h2>
        </div>
        {categories.length ? (
          <div className="cgrid">
            {categories.slice(0, 6).map((c) => <CategoryCard key={c._id} category={c} />)}
          </div>
        ) : (
          <p className="muted">Categories will appear here once added.</p>
        )}
        <div className="center">
          <Link to="/categories" className="btn btn-light">View All Categories <ChevronRight size={16} /></Link>
        </div>
      </section>

      <section className="promo-grid">
        <Link to="/contact?type=quote" className="promo promo-blue">
          <Megaphone size={34} />
          <div><strong>Request a Quote</strong><span>Best price for bulk & dealer orders</span></div>
        </Link>
        <Link to="/contact?type=suggestion" className="promo promo-gold">
          <PackagePlus size={34} />
          <div><strong>Suggest a Product</strong><span>Can't find it? Tell us, we'll source it</span></div>
        </Link>
        <Link to="/products?flag=rental" className="promo promo-green">
          <CalendarClock size={34} />
          <div><strong>Rent Equipment</strong><span>Daily rentals for seasonal work</span></div>
        </Link>
        <Link to="/contact?type=service" className="promo promo-red">
          <Wrench size={34} />
          <div><strong>Service & Repair</strong><span>Book servicing for your machines</span></div>
        </Link>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>{TABS.find((t) => t.key === tab).label}</h2>
          <Link to={`/products?flag=${tab}`}>View All <ChevronRight size={16} /></Link>
        </div>
        {tabItems === null ? <Loader /> : tabItems.length ? <ProductGrid items={tabItems} /> : (
          <EmptyState icon={Gift} title="Nothing here yet" text="Check back soon for new products." />
        )}
      </section>

      {featured?.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Featured Products</h2>
            <Link to="/products?flag=featured">View All <ChevronRight size={16} /></Link>
          </div>
          <ProductGrid items={featured} />
        </section>
      )}

      <RecentlyViewed />

      <section className="section why">
        <h2>Why buy from us</h2>
        <div className="why-grid">
          <div><BadgeCheck size={28} /><strong>Genuine Products</strong><span>Authorised brands only</span></div>
          <div><ShieldCheck size={28} /><strong>Warranty Support</strong><span>Hassle-free claims</span></div>
          <div><Wrench size={28} /><strong>Service & Spares</strong><span>Trained technicians</span></div>
          <div><IndianRupee size={28} /><strong>Easy EMI</strong><span>Finance options available</span></div>
          <div><Truck size={28} /><strong>Delivery</strong><span>To your farm or shop</span></div>
        </div>
      </section>
    </div>
  );
}
