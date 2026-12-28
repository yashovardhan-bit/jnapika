import React from 'react';
import { ShoppingBag, ShoppingCart } from 'lucide-react';
import './ProductCard.css';

export default function ProductCard({
  product,
  onOrderNow,
  onAddToCart,
  onQuickView
}) {
  const isOutOfStock = product.isAvailable === false || product.stockQuantity === 0;
  const badgeText = isOutOfStock
    ? 'Out of Stock'
    : product.offerBadge || (product.isFeatured ? 'Featured' : '');

  return (
    <div className="bestseller-card-item">
      {/* Product Image */}
      <div className="card-image-box" onClick={() => onQuickView(product)}>
        <img
          src={product.image}
          alt={product.name}
          className="card-img-element"
          loading="lazy"
          style={isOutOfStock ? { opacity: 0.65 } : undefined}
        />
        {badgeText && (
          <span
            className="card-badge-pill"
            style={isOutOfStock ? { background: '#6b7280' } : undefined}
          >
            {badgeText}
          </span>
        )}
      </div>

      {/* Product Details */}
      <div className="card-details-box">
        <h3 className="card-title-text" onClick={() => onQuickView(product)}>
          {product.name}
        </h3>

        <div className="card-price-row">
          <span className="price-bold-text">
            ₹{product.price}
            {product.priceNote ? (
              <span style={{ fontSize: '0.72rem', fontWeight: 500, color: '#888', marginLeft: '4px' }}>
                {product.priceNote}
              </span>
            ) : null}
          </span>
          {product.originalPrice && product.originalPrice > product.price && (
            <span className="original-price-text">₹{product.originalPrice}</span>
          )}
        </div>

        {/* Action Buttons */}
        <div className="card-actions-row">
          <button
            onClick={() => onOrderNow(product)}
            className="btn-card-order-now"
            title={isOutOfStock ? 'Out of Stock' : 'Order Now'}
            disabled={isOutOfStock}
            style={isOutOfStock ? { opacity: 0.55, cursor: 'not-allowed' } : undefined}
          >
            <ShoppingBag size={14} />
            <span>{isOutOfStock ? 'Unavailable' : 'Order Now'}</span>
          </button>

          <button
            onClick={() => onAddToCart(product)}
            className="btn-card-add-cart"
            title={isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
            disabled={isOutOfStock}
            style={isOutOfStock ? { opacity: 0.55, cursor: 'not-allowed' } : undefined}
          >
            <ShoppingCart size={14} />
            <span>Cart</span>
          </button>
        </div>
      </div>
    </div>
  );
}
