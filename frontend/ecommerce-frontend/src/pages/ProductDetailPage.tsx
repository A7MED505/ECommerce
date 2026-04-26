import { useEffect, useState, type FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { productsApi, cartApi, ratingsApi, recommendationsApi } from '../api';
import { useAuth } from '../context/AuthContext';
import type { Product, Rating } from '../types';

function getProductStock(product: Product) {
  return product.stock ?? product.stockQuantity ?? 0;
}

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { token } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [loading, setLoading] = useState(true);
  const [addingToCart, setAddingToCart] = useState(false);
  const [cartMsg, setCartMsg] = useState('');
  const [quantity, setQuantity] = useState(1);

  const [ratingScore, setRatingScore] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [ratingMsg, setRatingMsg] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);

  useEffect(() => {
    if (!id) return;
    const productId = id;
    setLoading(true);

    async function loadProductData() {
      try {
        const p = await productsApi.getById(productId);
        setProduct(p);

        try {
          const r = await ratingsApi.forProduct(productId);
          setRatings(r);
        } catch {
          setRatings([]);
        }

        if (token) {
          recommendationsApi.track(productId, 'VIEW').catch(() => {});
        }
      } catch {
        navigate('/');
      } finally {
        setLoading(false);
      }
    }

    void loadProductData();
  }, [id, token, navigate]);

  async function addToCart() {
    if (!token) { navigate('/login'); return; }
    setAddingToCart(true);
    setCartMsg('');
    try {
      await cartApi.add(id!, quantity);
      setCartMsg('Added to cart!');
    } catch {
      setCartMsg('Failed to add to cart');
    } finally {
      setAddingToCart(false);
    }
  }

  async function submitRating(e: FormEvent) {
    e.preventDefault();
    if (!token) { navigate('/login'); return; }
    setSubmittingRating(true);
    setRatingMsg('');
    try {
      const newRating = await ratingsApi.submit(id!, ratingScore, ratingComment);
      setRatings(prev => [newRating, ...prev]);
      setRatingComment('');
      setRatingMsg('Review submitted!');
    } catch {
      setRatingMsg('Failed to submit review');
    } finally {
      setSubmittingRating(false);
    }
  }

  if (loading) return <div className="page-container loading-spinner">Loading...</div>;
  if (!product) return null;

  const stock = getProductStock(product);

  return (
    <div className="page-container">
      <button className="btn-back" onClick={() => navigate(-1)}>← Back</button>

      <div className="product-detail">
        <div className="product-detail-img">
          <img
            src={product.imageUrl}
            alt={product.name}
            onError={e => { (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${product.id}/600/400`; }}
          />
        </div>
        <div className="product-detail-info">
          <span className="product-category">{product.category}</span>
          <h1>{product.name}</h1>
          <div className="detail-rating">
            {'★'.repeat(Math.round(product.averageRating))}{'☆'.repeat(5 - Math.round(product.averageRating))}
            <span>({ratings.length} reviews)</span>
          </div>
          <p className="detail-desc">{product.description}</p>
          <div className="detail-tags">
            {product.tags?.map(tag => <span key={tag} className="tag">#{tag}</span>)}
          </div>
          <div className="detail-price">${product.price.toFixed(2)}</div>
          <div className={`detail-stock ${stock > 0 ? 'in' : 'out'}`}>
            {stock > 0 ? `${stock} in stock` : 'Out of stock'}
          </div>

          {stock > 0 && (
            <div className="add-to-cart">
              <div className="qty-selector">
                <button onClick={() => setQuantity(q => Math.max(1, q - 1))}>−</button>
                <span>{quantity}</span>
                <button onClick={() => setQuantity(q => Math.min(stock, q + 1))}>+</button>
              </div>
              <button className="btn-primary btn-cart" onClick={addToCart} disabled={addingToCart}>
                {addingToCart ? 'Adding...' : 'Add to Cart'}
              </button>
            </div>
          )}
          {cartMsg && <div className={cartMsg.includes('!') ? 'success-msg' : 'error-msg'}>{cartMsg}</div>}
        </div>
      </div>

      {/* Reviews */}
      <div className="reviews-section">
        <h2>Reviews</h2>

        {token && (
          <form onSubmit={submitRating} className="review-form">
            <h3>Write a Review</h3>
            <div className="star-selector">
              {[1,2,3,4,5].map(n => (
                <button type="button" key={n} onClick={() => setRatingScore(n)}
                  className={`star-btn ${n <= ratingScore ? 'active' : ''}`}>★</button>
              ))}
            </div>
            <textarea
              value={ratingComment}
              onChange={e => setRatingComment(e.target.value)}
              placeholder="Share your thoughts..."
              rows={3}
            />
            <button type="submit" className="btn-primary" disabled={submittingRating}>
              {submittingRating ? 'Submitting...' : 'Submit Review'}
            </button>
            {ratingMsg && <div className={ratingMsg.includes('!') ? 'success-msg' : 'error-msg'}>{ratingMsg}</div>}
          </form>
        )}

        {ratings.length === 0 ? (
          <p className="no-reviews">No reviews yet. Be the first!</p>
        ) : (
          <div className="reviews-list">
            {ratings.map(r => (
              <div key={r.id} className="review-card">
                <div className="review-header">
                  <span className="review-stars">{'★'.repeat(r.score)}{'☆'.repeat(5 - r.score)}</span>
                  <span className="review-date">{new Date(r.createdAt).toLocaleDateString()}</span>
                </div>
                <p>{r.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
