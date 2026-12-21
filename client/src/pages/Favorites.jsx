import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { api } from '../api';
import { useStore } from '../context/StoreContext';
import { ProductGrid } from '../components/ProductCard';
import Loader, { EmptyState } from '../components/Loader';

export default function Favorites() {
  const { favorites } = useStore();
  const [items, setItems] = useState(null);
  const ids = favorites.join(',');

  useEffect(() => {
    if (!ids) {
      setItems([]);
      return;
    }
    api.get(`/products?ids=${ids}&limit=100`)
      .then((r) => {
        const order = ids.split(',');
        setItems(r.items.sort((a, b) => order.indexOf(a._id) - order.indexOf(b._id)));
      })
      .catch(() => setItems([]));
  }, [ids]);

  return (
    <div className="container">
      <h1 className="page-title">My Favourites</h1>
      {items === null ? (
        <Loader />
      ) : items.length ? (
        <ProductGrid items={items.filter((p) => favorites.includes(p._id))} />
      ) : (
        <EmptyState icon={Star} title="No favourites yet" text="Tap the ☆ on any product to save it here. Saved on this device only.">
          <Link to="/categories" className="btn btn-primary">Browse products</Link>
        </EmptyState>
      )}
    </div>
  );
}
