import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

const EMPTY = { name: '', description: '', price: '', category: '', image: '', stock: '' };

export default function Admin() {
  const { token, user } = useAuth();
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = () => api('/products').then(setProducts).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  if (!token) return <Navigate to="/login" replace />;
  if (user?.role !== 'admin')
    return <main><h1>Admins only</h1><p className="muted">This page is for store admins. If you were just made an admin, log out and log in again.</p></main>;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const reset = () => { setForm(EMPTY); setEditingId(null); };

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setMessage('');
    try {
      const body = { ...form, price: Number(form.price), stock: Number(form.stock || 0) };
      if (editingId) await api(`/products/${editingId}`, { method: 'PUT', token, body });
      else await api('/products', { method: 'POST', token, body });
      setMessage(editingId ? 'Product updated.' : 'Product added.');
      reset();
      load();
    } catch (err) { setError(err.message); }
  };

  const edit = (p) => {
    setEditingId(p._id);
    setForm({ name: p.name, description: p.description || '', price: p.price, category: p.category, image: p.image || '', stock: p.stock });
    setMessage(''); setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.name}"? This can't be undone.`)) return;
    setError(''); setMessage('');
    try {
      await api(`/products/${p._id}`, { method: 'DELETE', token });
      setMessage('Product deleted.');
      load();
    } catch (err) { setError(err.message); }
  };

  return (
    <main>
      <h1>Manage products</h1>
      <form onSubmit={submit} className="admin-form">
        <h2>{editingId ? 'Edit product' : 'Add a product'}</h2>
        <div className="two">
          <label>Name<input required value={form.name} onChange={set('name')} /></label>
          <label>Category<input required value={form.category} onChange={set('category')} placeholder="Kitchen, Bags, Home…" /></label>
          <label>Price ($)<input required type="number" min="0" step="0.01" value={form.price} onChange={set('price')} /></label>
          <label>Stock<input type="number" min="0" step="1" value={form.stock} onChange={set('stock')} /></label>
        </div>
        <label>Image link<input value={form.image} onChange={set('image')} placeholder="https://…" /></label>
        <label>Description<input value={form.description} onChange={set('description')} /></label>
        {error && <p className="error">{error}</p>}
        {message && <p className="ok">{message}</p>}
        <div className="row">
          <button className="btn">{editingId ? 'Save changes' : 'Add product'}</button>
          {editingId && <button type="button" className="link" onClick={reset}>Cancel editing</button>}
        </div>
      </form>

      <h2>All products ({products.length})</h2>
      {products.map((p) => (
        <div className="line" key={p._id}>
          <img src={p.image} alt="" />
          <div className="grow">
            <strong>{p.name}</strong>
            <div className="muted">{p.category} · ${p.price.toFixed(2)} · {p.stock} in stock</div>
          </div>
          <button className="link" onClick={() => edit(p)}>Edit</button>
          <button className="link danger" onClick={() => remove(p)}>Delete</button>
        </div>
      ))}
    </main>
  );
}
