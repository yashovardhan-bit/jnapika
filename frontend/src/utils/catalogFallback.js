import { PRODUCTS as RAW_PRODUCTS, CATEGORIES as RAW_CATEGORIES } from '../data/mockData';
import { normalizeProduct } from '../config/api';

// Cleans legacy mockData duplicates (prod-45..47) and string prices so the offline
// fallback never causes duplicate React keys or NaN cart totals.
export function getNormalizedFallbackProducts() {
  const seen = new Set();
  return RAW_PRODUCTS.filter(Boolean).map((p, idx) => {
    let id = String(p.id || `prod-${idx + 1}`);
    if (seen.has(id)) {
      id = `${id}-${String(p.category || 'item').toLowerCase()}`;
    }
    seen.add(id);
    return normalizeProduct({ ...p, id });
  });
}

export function getNormalizedFallbackCategories() {
  return RAW_CATEGORIES.map((c) => ({
    ...c,
    id: c.id || c.slug,
    slug: c.id || c.slug
  }));
}
