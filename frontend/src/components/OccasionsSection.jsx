import React from 'react';
import { OCCASIONS } from '../data/mockData';
import './OccasionsSection.css';

export default function OccasionsSection({ categories, selectedCategory, setSelectedCategory }) {
  const source = Array.isArray(categories) && categories.length > 0 ? categories : OCCASIONS;
  const occasionItems = source.filter((o) => (o.id || o.slug) !== 'all' && o.image);

  return (
    <section id="occasions" className="occasions-section">
      <div className="section-header-title-box">
        <h2 className="section-main-title">SHOP BY CATEGORIES</h2>
        <div className="title-heart-accent">♡</div>
      </div>

      <div className="occasions-slider-wrapper">
        <div className="occasions-cards-row">
          {occasionItems.map((occ) => {
            const catId = occ.id || occ.slug;
            return (
              <div
                key={catId}
                onClick={() => setSelectedCategory(catId)}
                className={`occasion-item-card ${selectedCategory === catId ? 'active-occasion' : ''}`}
              >
                <div className="occasion-img-box">
                  <img src={occ.image} alt={occ.name} className="occasion-img" />
                  <span className="occasion-badge">{occ.badge || 'Popular'}</span>
                </div>
                <div className="occasion-info-box">
                  <h3 className="occasion-name-text">{occ.name}</h3>
                  <p className="occasion-count-text">
                    {typeof occ.productCount === 'number' && occ.productCount > 0
                      ? `${occ.productCount} gift${occ.productCount === 1 ? '' : 's'}`
                      : occ.count || ''}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
