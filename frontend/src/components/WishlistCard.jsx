import React from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Eye, ShoppingCart } from 'lucide-react';
import { useCart } from '../context/CartContext';

const WishlistCard = ({ product, onRemove, removing }) => {
  const { addToCart, actionLoading } = useCart();
  const inStock = product.stock > 0;
  const isAdding = actionLoading[product._id];

  return (
    <div className="product-card">
      <div className="product-image-container">
        <img
          src={product.image}
          alt={product.name}
          className="product-image"
          onError={(e) => {
            if (e.target.dataset.fallback) return;
            e.target.dataset.fallback = 'true';
            e.target.src =
              'https://images.unsplash.com/photo-1560343090-f0409e92791a?w=600&auto=format&fit=crop&q=80';
          }}
        />
        <span className="badge-category">{product.category}</span>
      </div>

      <div className="product-body">
        <h3 className="product-name">{product.name}</h3>
        <div className="product-price">₹{product.price?.toLocaleString('en-IN')}</div>

        <div className="product-meta">
          <span className={`stock-tag ${inStock ? 'stock-in' : 'stock-out'}`}>
            {inStock ? `In Stock (${product.stock} units left)` : 'Out of Stock'}
          </span>
        </div>

        <div className="product-card-actions">
          <button
            type="button"
            onClick={() => addToCart(product._id)}
            className="btn btn-primary btn-sm btn-block"
            disabled={!inStock || isAdding}
          >
            <ShoppingCart size={15} />
            <span>{isAdding ? 'Adding...' : 'Move to Cart'}</span>
          </button>

          <Link
            to={`/products/${product._id}`}
            className="btn btn-outline btn-sm btn-block"
          >
            <Eye size={15} />
            <span>View Details</span>
          </Link>

          <button
            type="button"
            onClick={() => onRemove(product._id)}
            className="btn btn-danger-outline btn-sm btn-block"
            disabled={removing}
          >
            <Trash2 size={15} />
            <span>{removing ? 'Removing...' : 'Remove ♥'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default WishlistCard;
