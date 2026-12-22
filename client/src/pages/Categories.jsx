import { LayoutGrid } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import CategoryCard from '../components/CategoryCard';
import { EmptyState } from '../components/Loader';

export default function Categories() {
  const { mainCategories: categories } = useStore();
  return (
    <div className="container">
      <h1 className="page-title">All Categories</h1>
      {categories.length ? (
        <div className="cgrid cgrid-lg">
          {categories.map((c) => <CategoryCard key={c._id} category={c} />)}
        </div>
      ) : (
        <EmptyState icon={LayoutGrid} title="No categories yet" />
      )}
    </div>
  );
}
