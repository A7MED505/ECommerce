import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { cartApi, ordersApi } from '../api';
import { useAuth } from '../context/AuthContext';
import type { Cart } from '../types';

export default function CartPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkingOut, setCheckingOut] = useState(false);
  const [address, setAddress] = useState('');
  const [showCheckout, setShowCheckout] = useState(false);
  const [orderMsg, setOrderMsg] = useState('');

  useEffect(() => {
    if (!token) { navigate('/login'); return; }
    cartApi.get().then(setCart).catch(() => {}).finally(() => setLoading(false));
  }, [token, navigate]);

  async function updateQty(productId: string, qty: number) {
    try {
      const updated = await cartApi.update(productId, qty);
      setCart(updated);
    } catch { /* ignore */ }
  }

  async function removeItem(productId: string) {
    try {
      const updated = await cartApi.remove(productId);
      setCart(updated);
    } catch { /* ignore */ }
  }

  async function placeOrder(e: FormEvent) {
    e.preventDefault();
    if (!address.trim()) return;
    setCheckingOut(true);
    try {
      await ordersApi.create(address);
      setOrderMsg('Order placed successfully!');
      setCart(null);
      setShowCheckout(false);
    } catch {
      setOrderMsg('Failed to place order');
    } finally {
      setCheckingOut(false);
    }
  }

  if (loading) return <div className="page-container loading-spinner">Loading cart...</div>;

  const items = cart?.items ?? [];
  const total = cart?.total ?? 0;

  if (orderMsg) {
    return (
      <div className="page-container">
        <div className="order-success">
          <div className="success-icon">✓</div>
          <h2>{orderMsg}</h2>
          <p>Thank you for your purchase!</p>
          <div className="order-success-actions">
            <Link to="/orders" className="btn-primary">View Orders</Link>
            <Link to="/" className="btn-secondary">Continue Shopping</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <h1 className="page-title">Shopping Cart</h1>

      {items.length === 0 ? (
        <div className="empty-state">
          <p>Your cart is empty.</p>
          <Link to="/" className="btn-primary">Start Shopping</Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-items">
            {items.map(item => (
              <div key={item.productId} className="cart-item">
                <img
                  src={item.imageUrl}
                  alt={item.productName}
                  className="cart-item-img"
                  onError={e => { (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${item.productId}/100/100`; }}
                />
                <div className="cart-item-info">
                  <Link to={`/products/${item.productId}`} className="cart-item-name">{item.productName}</Link>
                  <div className="cart-item-price">${item.price.toFixed(2)} each</div>
                </div>
                <div className="cart-item-controls">
                  <button onClick={() => updateQty(item.productId, item.quantity - 1)} disabled={item.quantity <= 1}>−</button>
                  <span>{item.quantity}</span>
                  <button onClick={() => updateQty(item.productId, item.quantity + 1)}>+</button>
                </div>
                <div className="cart-item-subtotal">${(item.price * item.quantity).toFixed(2)}</div>
                <button className="btn-remove" onClick={() => removeItem(item.productId)}>✕</button>
              </div>
            ))}
          </div>

          <div className="cart-summary">
            <h3>Order Summary</h3>
            <div className="summary-row"><span>Items ({items.reduce((s, i) => s + i.quantity, 0)})</span><span>${total.toFixed(2)}</span></div>
            <div className="summary-row"><span>Shipping</span><span>Free</span></div>
            <div className="summary-total"><span>Total</span><span>${total.toFixed(2)}</span></div>

            {!showCheckout ? (
              <button className="btn-primary btn-full" onClick={() => setShowCheckout(true)}>
                Proceed to Checkout
              </button>
            ) : (
              <form onSubmit={placeOrder} className="checkout-form">
                <label>Shipping Address</label>
                <textarea
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  placeholder="Enter your full shipping address..."
                  required
                  rows={3}
                />
                <button type="submit" className="btn-primary btn-full" disabled={checkingOut}>
                  {checkingOut ? 'Placing order...' : `Place Order — $${total.toFixed(2)}`}
                </button>
                <button type="button" className="btn-secondary btn-full" onClick={() => setShowCheckout(false)}>
                  Cancel
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
