import React from 'react';
import { X } from 'lucide-react';
import ProductCard from './ProductCard';
import { OCCASIONS } from '../data/mockData';
import './ProductGrid.css';

export default function ProductGrid({
  products = [],
  categories = [],
  loading = false,
  selectedCategory,
  setSelectedCategory,
  searchQuery = '',
  onClearSearch,
  onOrderNow,
  onAddToCart,
  onQuickView
}) {
  const catSource = categories.length > 0 ? categories : OCCASIONS;
  const categoriesList = [
    { id: 'all', name: 'All Products' },
    ...catSource
      .filter((o) => (o.id || o.slug) !== 'all')
      .map((o) => ({ id: o.id || o.slug, name: o.name }))
  ];

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredProducts = products.filter((p) => {
    const cat = p.category || p.categorySlug;
    if (selectedCategory !== 'all' && cat !== selectedCategory) return false;
    if (normalizedSearch) {
      const hay = `${p.name || ''} ${p.description || ''} ${cat || ''} ${p.material || ''}`.toLowerCase();
      return hay.includes(normalizedSearch);
    }
    return true;
  });

  return (
    <section id="products-catalog" className="bestsellers-section">
      <div className="bestsellers-header-row">
        <div>
          <h2 className="section-main-title">OUR HANDCRAFTED PRODUCTS</h2>
          <div className="title-heart-accent">♡</div>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="products-category-tabs">
        {categoriesList.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`cat-tab-btn ${selectedCategory === cat.id ? 'active' : ''}`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Active Search Indicator */}
      {normalizedSearch && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.6rem',
            marginBottom: '1.25rem',
            fontSize: '0.9rem',
            color: 'var(--neutral-body)'
          }}
        >
          <span>
            Showing results for <strong>"{searchQuery}"</strong> ({filteredProducts.length})
          </span>
          {onClearSearch && (
            <button
              onClick={onClearSearch}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.2rem',
                padding: '0.25rem 0.65rem',
                borderRadius: '999px',
                background: '#fff0ed',
                color: '#d95e68',
                fontWeight: 600,
                fontSize: '0.8rem'
              }}
            >
              <X size={13} /> Clear
            </button>
          )}
        </div>
      )}

      {/* Grid of Product Cards */}
      <div className="bestsellers-grid-container">
        {loading && products.length === 0 ? (
          <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '3rem 1rem', color: '#888' }}>
            Loading handcrafted gifts...
          </div>
        ) : filteredProducts.length > 0 ? (
          filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onOrderNow={onOrderNow}
              onAddToCart={onAddToCart}
              onQuickView={onQuickView}
            />
          ))
        ) : (
          <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '3rem 1rem' }}>
            <p style={{ fontSize: '1rem', color: 'var(--neutral-muted)' }}>
              No products found matching your selection.
            </p>
            <button
              onClick={() => {
                setSelectedCategory('all');
                if (onClearSearch) onClearSearch();
              }}
              style={{ marginTop: '0.5rem', color: 'var(--coral-pink)', fontWeight: 700 }}
            >
              Show All Products
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
