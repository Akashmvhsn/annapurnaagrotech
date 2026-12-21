import { Link } from 'react-router-dom';
import { Star, Minus, Plus, CalendarClock } from 'lucide-react';
import SmartImage from './SmartImage';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { formatPrice, discountPct, STOCK_LABELS } from '../utils/format';

export function QtyStepper({ qty, onChange, small }) {
  return (
    <div className={`stepper ${small ? 'stepper-sm' : ''}`}>
      <button type="button" onClick={() => onChange(qty - 1)} aria-label="Decrease quantity"><Minus size={16} /></button>
      <span>{qty}</span>
      <button type="button" onClick={() => onChange(qty + 1)} aria-label="Increase quantity"><Plus size={16} /></button>
    </div>
  );
}

export default function ProductCard({ product: p }) {
  const { isFavorite, toggleFavorite, addToCart, qtyInCart, setQty } = useStore();
  const toast = useToast();
  const qty = qtyInCart(p._id);
  const off = discountPct(p.price, p.mrp);
  const fav = isFavorite(p._id);
  const unavailable = p.stockStatus === 'out_of_stock';

  return (
    <article className="pcard">
      <Link to={`/product/${p.slug}`} className="pcard-img">
        <SmartImage src={p.image} alt={p.name} />
        {off > 0 && <span className="badge badge-offer">{off}% OFF</span>}
      </Link>
      <div className="pcard-body">
        <button
          type="button"
          className={`fav-btn ${fav ? 'active' : ''}`}
          onClick={() => {
            toggleFavorite(p._id);
            toast(fav ? 'Removed from favourites' : 'Added to favourites');
          }}
          aria-label={fav ? 'Remove from favourites' : 'Add to favourites'}
        >
          <Star size={18} fill={fav ? 'currentColor' : 'none'} />
        </button>
        <Link to={`/product/${p.slug}`} className="pcard-name">{p.name}</Link>
        {p.highlight && <p className="pcard-highlight">{p.highlight}</p>}
        <div className="pcard-tags">
          {p.stockStatus && p.stockStatus !== 'in_stock' && (
            <span className={`chip chip-${p.stockStatus}`}>{STOCK_LABELS[p.stockStatus]}</span>
          )}
          {p.rentalAvailable && (
            <span className="chip chip-rent"><CalendarClock size={12} /> Rent {p.rentPerDay ? `${formatPrice(p.rentPerDay)}/day` : 'available'}</span>
          )}
        </div>
        <div className="pcard-foot">
          <div className="price">
            <strong>{formatPrice(p.price)}</strong>
            {off > 0 && <s>{formatPrice(p.mrp)}</s>}
          </div>
          {qty > 0 ? (
            <QtyStepper small qty={qty} onChange={(n) => setQty(p._id, n)} />
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                addToCart(p);
                toast(unavailable ? 'Added – we will confirm availability' : 'Added to enquiry cart');
              }}
            >
              Add
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ items }) {
  return (
    <div className="pgrid">
      {items.map((p) => (
        <ProductCard key={p._id} product={p} />
      ))}
    </div>
  );
}
