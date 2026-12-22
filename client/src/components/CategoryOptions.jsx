import { groupCategories } from '../utils/categories';

/**
 * <option>s for a category <select>: each main category followed by its subcategories
 * ("Brush Cutter", "Brush Cutter › Husqvarna", ...). valueKey is '_id' or 'slug'.
 */
export default function CategoryOptions({ categories, valueKey = '_id' }) {
  return groupCategories(categories).map((m) => [
    <option key={m._id} value={m[valueKey]}>{m.name}</option>,
    ...m.children.map((c) => (
      <option key={c._id} value={c[valueKey]}>{`${m.name} › ${c.name}`}</option>
    )),
  ]);
}
