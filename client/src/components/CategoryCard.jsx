import { Link } from 'react-router-dom';
import SmartImage from './SmartImage';

export default function CategoryCard({ category: c }) {
  return (
    <Link to={`/category/${c.slug}`} className="ccard">
      <div className="ccard-img">
        <SmartImage src={c.image} alt={c.name} iconSize={34} />
      </div>
      <span className="ccard-name">{c.name}</span>
      {c.productCount > 0 && <span className="ccard-count">{c.productCount} item{c.productCount === 1 ? '' : 's'}</span>}
    </Link>
  );
}
