import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { groupCategories } from '../utils/categories';

const StoreContext = createContext(null);

function useLocalState(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage unavailable */
    }
  }, [key, value]);
  return [value, setValue];
}

const snapshot = (p) => ({ _id: p._id, name: p.name, slug: p.slug, price: p.price, image: p.image, highlight: p.highlight });

/** Visitor-side state: enquiry cart, favourites, recently viewed + site settings & categories. */
export function StoreProvider({ children }) {
  const [settings, setSettings] = useState(null);
  const [categories, setCategories] = useState([]);
  const [cart, setCart] = useLocalState('agri_cart', []);
  const [favorites, setFavorites] = useLocalState('agri_favorites', []);
  const [recent, setRecent] = useLocalState('agri_recent', []);

  const loadSettings = useCallback(() => api.get('/settings').then(setSettings).catch(() => {}), []);
  const loadCategories = useCallback(() => api.get('/categories').then(setCategories).catch(() => {}), []);

  useEffect(() => {
    loadSettings();
    loadCategories();
  }, [loadSettings, loadCategories]);

  useEffect(() => {
    if (settings?.businessName) document.title = settings.businessName;
  }, [settings]);

  const value = useMemo(() => {
    const cartCount = cart.reduce((s, i) => s + i.qty, 0);
    const cartTotal = cart.reduce((s, i) => s + i.qty * (i.price || 0), 0);
    return {
      settings, loadSettings, categories, loadCategories,
      // main categories only, each with .children (its subcategories)
      mainCategories: groupCategories(categories),
      cart, cartCount, cartTotal,
      addToCart: (p, qty = 1) =>
        setCart((c) => {
          const found = c.find((x) => x._id === p._id);
          if (found) return c.map((x) => (x._id === p._id ? { ...x, qty: x.qty + qty } : x));
          return [...c, { ...snapshot(p), qty }];
        }),
      setQty: (id, qty) =>
        setCart((c) => (qty <= 0 ? c.filter((x) => x._id !== id) : c.map((x) => (x._id === id ? { ...x, qty } : x)))),
      replaceCart: setCart,
      clearCart: () => setCart([]),
      qtyInCart: (id) => cart.find((x) => x._id === id)?.qty || 0,
      favorites,
      isFavorite: (id) => favorites.includes(id),
      toggleFavorite: (id) => setFavorites((f) => (f.includes(id) ? f.filter((x) => x !== id) : [id, ...f])),
      recent,
      addRecent: (id) => setRecent((r) => [id, ...r.filter((x) => x !== id)].slice(0, 12)),
    };
  }, [settings, loadSettings, categories, loadCategories, cart, setCart, favorites, setFavorites, recent, setRecent]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useStore = () => useContext(StoreContext);
