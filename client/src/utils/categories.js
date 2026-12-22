// Categories come from the API as a flat list; subcategories carry `parent` (the main category's id).

const id = (v) => (v && typeof v === 'object' ? String(v._id) : v ? String(v) : '');

/** Main categories, each with `children` (its subcategories), in the API's display order. */
export function groupCategories(list = []) {
  const ids = new Set(list.map((c) => String(c._id)));
  // A subcategory whose main category is not in the list is shown as a main category
  const isMain = (c) => !c.parent || !ids.has(id(c.parent));
  return list
    .filter(isMain)
    .map((m) => ({ ...m, children: list.filter((c) => !isMain(c) && id(c.parent) === String(m._id)) }));
}

/** The main category for a category (itself if it is already a main category). */
export function mainCategoryOf(cat, list = []) {
  if (!cat?.parent) return cat || null;
  return list.find((c) => String(c._id) === id(cat.parent)) || cat;
}

/** "Brush Cutter › Husqvarna" for a subcategory (parent populated or looked up in list). */
export function categoryLabel(cat, list = []) {
  if (!cat) return '';
  if (!cat.parent) return cat.name;
  const parent = typeof cat.parent === 'object' ? cat.parent : list.find((c) => String(c._id) === id(cat.parent));
  return parent?.name ? `${parent.name} › ${cat.name}` : cat.name;
}
