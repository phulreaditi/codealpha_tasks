import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Checkout() {
  const { token } = useAuth();
  const { items, total, clear } = useCart();
  const nav = useNavigate();
  const [f, setF] = useState({ fullName: '', address: '', city: '', postalCode: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!token) return <Navigate to="/login" state={{ from: '/checkout' }} replace />;
  if (items.length === 0) return <Navigate to="/cart" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api('/orders', {
        method: 'POST', token,
        body: { items: items.map((i) => ({ productId: i._id, qty: i.qty })), shippingAddress: f },
      });
      clear();
      nav('/orders');
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <main className="narrow">
      <h1>Checkout</h1>
      <form onSubmit={submit}>
        {[['fullName', 'Full name'], ['address', 'Address'], ['city', 'City'], ['postalCode', 'Postal code']].map(([k, label]) => (
          <label key={k}>{label}
            <input required value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
          </label>
        ))}
        <p className="total">Total: ${total.toFixed(2)}</p>
        {error && <p className="error">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button>
      </form>
    </main>
  );
}
