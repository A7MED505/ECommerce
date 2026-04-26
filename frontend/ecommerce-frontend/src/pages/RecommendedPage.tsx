import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { recommendationsApi } from '../api';
import { useAuth } from '../context/AuthContext';
import type { Product } from '../types';

export default function RecommendedPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) { navigate('/login'); return; }
    recommendationsApi.get(8)
      .then(setProducts)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token, navigate]);

  if (loading) return <div className="page-container loading-spinner">Loading recommendations...</div>;

  return (
    <div className="page-container">
      <div className="recommendations-header">
        <h1>Recommended For You</h1>
        <p>Personalized picks based on your browsing and ratings</p>
      </div>

      {products.length === 0 ? (
        <div className="empty-state">
          <p>Browse more products to get personalized recommendations!</p>
          <Link to="/" className="btn-primary">Browse Products</Link>
        </div>
      ) : (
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
                  <span className="stars">{'★'.repeat(Math.round(p.averageRating))}{'☆'.repeat(5 - Math.round(p.averageRating))}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
