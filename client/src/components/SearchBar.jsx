import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowRight } from 'lucide-react';

export default function SearchBar({ initial = '', autoFocus = false }) {
  const [q, setQ] = useState(initial);
  const navigate = useNavigate();
  useEffect(() => {
    setQ(initial);
  }, [initial]);

  return (
    <form
      className="searchbar"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        navigate(q.trim() ? `/products?q=${encodeURIComponent(q.trim())}` : '/products');
      }}
    >
      <Search size={20} className="searchbar-icon" />
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search for Machines, Parts & More…"
        aria-label="Search products"
        autoFocus={autoFocus}
      />
      <button type="submit" aria-label="Search"><ArrowRight size={18} /></button>
    </form>
  );
}
