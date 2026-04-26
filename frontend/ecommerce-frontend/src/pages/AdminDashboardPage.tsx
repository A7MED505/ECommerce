import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { adminApi, productsApi } from '../api';
import { useAuth } from '../context/AuthContext';
import type { Order, Product } from '../types';

const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

type ProductForm = {
  name: string;
  description: string;
  price: string;
  category: string;
  imageUrl: string;
  stock: string;
  tags: string;
};

const emptyForm: ProductForm = {
  name: '',
  description: '',
  price: '',
  category: '',
  imageUrl: '',
  stock: '',
  tags: '',
};

function getProductStock(product: Product) {
  return product.stock ?? product.stockQuantity ?? 0;
}

export default function AdminDashboardPage() {
  const { token, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    if (!isAdmin) {
      navigate('/');
      return;
    }

    void loadDashboard();
  }, [token, isAdmin, navigate]);

  async function loadDashboard() {
    setLoading(true);
    setError('');
    try {
      const [productList, orderList] = await Promise.all([
        productsApi.getAll(),
        adminApi.getOrders(),
      ]);
      setProducts(productList);
      setOrders(orderList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin dashboard');
    } finally {
      setLoading(false);
    }
  }

  const orderTotals = useMemo(() => ({
    revenue: orders.reduce((sum, order) => sum + order.totalAmount, 0),
    pending: orders.filter(order => order.status === 'PENDING').length,
  }), [orders]);

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
  }

  function startEdit(product: Product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      description: product.description,
      price: String(product.price),
      category: product.category,
      imageUrl: product.imageUrl,
      stock: String(getProductStock(product)),
      tags: product.tags.join(', '),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      category: form.category.trim(),
      imageUrl: form.imageUrl.trim(),
      stock: Number(form.stock),
      tags: form.tags.split(',').map(tag => tag.trim()).filter(Boolean),
    };

    try {
      if (editingId) {
        const updated = await adminApi.updateProduct(editingId, payload);
        setProducts(current => current.map(product => product.id === editingId ? updated : product));
        setMessage('Product updated successfully.');
      } else {
        const created = await adminApi.createProduct(payload);
        setProducts(current => [created, ...current]);
        setMessage('Product created successfully.');
      }
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setError('');
    setMessage('');
    try {
      await adminApi.deleteProduct(id);
      setProducts(current => current.filter(product => product.id !== id));
      if (editingId === id) {
        resetForm();
      }
      setMessage('Product deleted successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete product');
    }
  }

  async function handleStatusChange(orderId: string, status: string) {
    setError('');
    try {
      const updated = await adminApi.updateOrderStatus(orderId, status);
      setOrders(current => current.map(order => order.id === orderId ? updated : order));
      setMessage('Order status updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update order status');
    }
  }

  if (!token || !isAdmin) {
    return null;
  }

  return (
    <div className="page-container admin-page">
      <section className="admin-hero">
        <div>
          <span className="admin-kicker">Admin Dashboard</span>
          <h1>Manage catalog and orders from one place</h1>
          <p>Products, inventory, and order status updates are all connected to the secured admin APIs.</p>
        </div>
        <div className="admin-stats">
          <div className="admin-stat-card">
            <strong>{products.length}</strong>
            <span>Products</span>
          </div>
          <div className="admin-stat-card">
            <strong>{orders.length}</strong>
            <span>Orders</span>
          </div>
          <div className="admin-stat-card">
            <strong>${orderTotals.revenue.toFixed(2)}</strong>
            <span>Revenue</span>
          </div>
          <div className="admin-stat-card">
            <strong>{orderTotals.pending}</strong>
            <span>Pending</span>
          </div>
        </div>
      </section>

      {message && <div className="success-msg">{message}</div>}
      {error && <div className="error-msg">{error}</div>}
      {loading && <div className="loading-spinner">Loading admin dashboard...</div>}

      {!loading && (
        <>
          <section className="admin-layout">
            <div className="admin-panel admin-form-panel">
              <div className="panel-header-row">
                <div>
                  <h2>{editingId ? 'Edit Product' : 'Create Product'}</h2>
                  <p>{editingId ? 'Update an existing catalog item.' : 'Add a new product to the store.'}</p>
                </div>
                {editingId && (
                  <button type="button" className="btn-secondary" onClick={resetForm}>Cancel Edit</button>
                )}
              </div>
              <form className="admin-product-form" onSubmit={handleSubmit}>
                <div className="admin-form-grid">
                  <div className="form-group">
                    <label>Name</label>
                    <input value={form.name} onChange={event => setForm(current => ({ ...current, name: event.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label>Category</label>
                    <input value={form.category} onChange={event => setForm(current => ({ ...current, category: event.target.value }))} required />
                  </div>
                  <div className="form-group admin-form-wide">
                    <label>Description</label>
                    <input value={form.description} onChange={event => setForm(current => ({ ...current, description: event.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label>Price</label>
                    <input type="number" step="0.01" min="0" value={form.price} onChange={event => setForm(current => ({ ...current, price: event.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label>Stock</label>
                    <input type="number" min="0" value={form.stock} onChange={event => setForm(current => ({ ...current, stock: event.target.value }))} required />
                  </div>
                  <div className="form-group admin-form-wide">
                    <label>Image URL</label>
                    <input value={form.imageUrl} onChange={event => setForm(current => ({ ...current, imageUrl: event.target.value }))} required />
                  </div>
                  <div className="form-group admin-form-wide">
                    <label>Tags</label>
                    <input value={form.tags} onChange={event => setForm(current => ({ ...current, tags: event.target.value }))} placeholder="electronics, premium, wireless" />
                  </div>
                </div>
                <button className="btn-primary" type="submit" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Update Product' : 'Create Product'}
                </button>
              </form>
            </div>

            <div className="admin-panel">
              <div className="panel-header-row">
                <div>
                  <h2>Products</h2>
                  <p>Quick inventory overview and editing shortcuts.</p>
                </div>
              </div>
              <div className="admin-products-list">
                {products.map(product => (
                  <div key={product.id} className="admin-product-card">
                    <div>
                      <Link to={`/products/${product.id}`} className="admin-product-title">{product.name}</Link>
                      <p className="admin-product-meta">{product.category} · ${product.price.toFixed(2)} · {getProductStock(product)} in stock</p>
                    </div>
                    <div className="admin-card-actions">
                      <button type="button" className="btn-secondary" onClick={() => startEdit(product)}>Edit</button>
                      <button type="button" className="btn-danger" onClick={() => handleDelete(product.id)}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="admin-panel admin-orders-panel">
            <div className="panel-header-row">
              <div>
                <h2>Orders</h2>
                <p>Track every order and update fulfillment status.</p>
              </div>
            </div>
            <div className="admin-orders-list">
              {orders.map(order => (
                <div key={order.id} className="admin-order-card">
                  <div className="admin-order-top">
                    <div>
                      <strong>#{order.id.slice(-8).toUpperCase()}</strong>
                      <span>{new Date(order.createdAt).toLocaleString()}</span>
                    </div>
                    <div className="admin-order-top-right">
                      <strong>${order.totalAmount.toFixed(2)}</strong>
                      <select value={order.status} onChange={event => void handleStatusChange(order.id, event.target.value)}>
                        {ORDER_STATUSES.map(status => <option key={status} value={status}>{status}</option>)}
                      </select>
                    </div>
                  </div>
                  <p className="admin-order-address">{order.shippingAddress}</p>
                  <div className="admin-order-items">
                    {order.items.map((item, index) => (
                      <div key={`${order.id}-${index}`} className="admin-order-item-row">
                        <span>{item.productName} × {item.quantity}</span>
                        <span>${(item.price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}