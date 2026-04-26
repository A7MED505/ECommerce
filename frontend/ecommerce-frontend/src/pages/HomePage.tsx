import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { productsApi } from '../api';
import type { Product } from '../types';

function getProductStock(product: Product) {
  return product.stock ?? product.stockQuantity ?? 0;
}

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [categories, setCategories] = useState<string[]>([]);

  useEffect(() => {
    productsApi.getCategories().then(setCategories).catch(() => {});
    loadProducts();
  }, []);

  async function loadProducts() {
    setLoading(true);
    setError('');
    try {
      const data = await productsApi.getAll({ category: category || undefined, search: search || undefined });
      setProducts(data);
    } catch {
      setError('Failed to load products');
    } finally {
      setLoading(false);
    }
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    loadProducts();
  }

  return (
    <div className="page-container">
      {/* Hero */}
      <section className="hero">
        <h1>Discover Something Beautiful</h1>
        <p>Curated products, smart recommendations, seamless checkout.</p>
      </section>

      {/* Filters */}
      <section className="filters">
        <form onSubmit={handleSearch} className="search-form">
          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="search-input"
          />
          <button type="submit" className="btn-primary">Search</button>
        </form>
        <div className="category-filters">
          <button
            className={`cat-btn ${category === '' ? 'active' : ''}`}
            onClick={() => { setCategory(''); setTimeout(loadProducts, 0); }}
          >All</button>
          {categories.map(cat => (
            <button
              key={cat}
              className={`cat-btn ${category === cat ? 'active' : ''}`}
              onClick={() => { setCategory(cat); }}
            >{cat}</button>
          ))}
        </div>
      </section>

      {/* Grid */}
      {loading && <div className="loading-spinner">Loading products...</div>}
      {error && <div className="error-msg">{error}</div>}
      {!loading && !error && (
        <div className="product-grid">
          {products.map(p => (
            <Link to={`/products/${p.id}`} key={p.id} className="product-card">
              <div className="product-img-wrap">
                <img src={p.imageUrl} alt={p.name} onError={e => {
                  (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${p.id}/400/300`;
                }} />
                <span className="product-category">{p.category}</span>
              </div>
              <div className="product-info">
                <h3>{p.name}</h3>
                <p className="product-desc">{p.description.slice(0, 80)}...</p>
                <div className="product-footer">
                  <span className="product-price">${p.price.toFixed(2)}</span>
                  <div className="product-meta">
                    <span className="stars">{'★'.repeat(Math.round(p.averageRating))}{'☆'.repeat(5 - Math.round(p.averageRating))}</span>
                    <span className={`stock ${getProductStock(p) > 0 ? 'in' : 'out'}`}>
                      {getProductStock(p) > 0 ? `${getProductStock(p)} left` : 'Out of stock'}
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
      {!loading && products.length === 0 && !error && (
        <div className="empty-state">No products found.</div>
      )}
    </div>
  );
}
