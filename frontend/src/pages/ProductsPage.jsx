import React, { useState, useEffect } from 'react';
import api from '../api/axiosInstance';
import ProductCard from '../components/ProductCard';
import { Search, Filter, AlertCircle, RefreshCw, PackageX } from 'lucide-react';

const CATEGORIES = [
  'All Categories',
  'Electronics',
  'Fashion',
  'Books',
  'Home & Living',
];

const ProductsPage = () => {
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchProducts = async (search = searchTerm, category = selectedCategory) => {
    setLoading(true);
    setError('');

    try {
      const params = {};
      if (search.trim()) {
        params.search = search.trim();
      }
      if (category && category !== 'All Categories') {
        params.category = category;
      }

      const response = await api.get('/products', { params });
      if (response.data.success) {
        setProducts(response.data.products);
      } else {
        setProducts([]);
      }
    } catch (err) {
      console.error('Error fetching products:', err);
      setError('Failed to load products from server. Please check your backend connection.');
    } finally {
      setLoading(false);
    }
  };

  // Debounced search effect
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts(searchTerm, selectedCategory);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchTerm, selectedCategory]);

  const handleCategoryChange = (e) => {
    setSelectedCategory(e.target.value);
  };

  return (
    <div>
      {/* Header */}
      <div className="catalog-header">
        <h1 className="catalog-title">Explore Catalog</h1>
        <p className="catalog-subtitle">
          Dynamic catalog loaded directly from MongoDB with search and filtering.
        </p>
      </div>

      {/* Search & Category Filter Controls */}
      <div className="catalog-controls">
        <div className="search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search products by name or keywords..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="category-filter">
          <Filter size={18} color="#64748b" />
          <select
            className="category-select"
            value={selectedCategory}
            onChange={handleCategoryChange}
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* UI State 1: Loading State */}
      {loading && (
        <div className="state-container">
          <div className="spinner"></div>
          <div className="state-title">Loading products...</div>
          <div className="state-message">
            Fetching product data from Express API and MongoDB.
          </div>
        </div>
      )}

      {/* UI State 2: Error State */}
      {!loading && error && (
        <div className="state-container">
          <AlertCircle size={44} color="#dc2626" style={{ marginBottom: '1rem' }} />
          <div className="state-title">Something went wrong</div>
          <div className="state-message">{error}</div>
          <button
            onClick={() => fetchProducts(searchTerm, selectedCategory)}
            className="btn btn-primary btn-sm"
          >
            <RefreshCw size={16} />
            <span>Try Again</span>
          </button>
        </div>
      )}

      {/* UI State 3: Empty State */}
      {!loading && !error && products.length === 0 && (
        <div className="state-container">
          <PackageX size={48} color="#94a3b8" style={{ marginBottom: '1rem' }} />
          <div className="state-title">No products found</div>
          <div className="state-message">
            No matching items for "<strong>{searchTerm || selectedCategory}</strong>".
            Try searching with a different term or clear filters.
          </div>
          <button
            onClick={() => {
              setSearchTerm('');
              setSelectedCategory('All Categories');
            }}
            className="btn btn-outline btn-sm"
          >
            Clear Filters
          </button>
        </div>
      )}

      {/* Products Grid Rendering using .map() */}
      {!loading && !error && products.length > 0 && (
        <div className="products-grid">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductsPage;
