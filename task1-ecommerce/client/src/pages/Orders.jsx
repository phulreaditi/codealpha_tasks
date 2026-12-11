import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function Orders() {
  const { token } = useAuth();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (token) api('/orders/mine', { token }).then(setOrders).catch((e) => setError(e.message));
  }, [token]);

  if (!token) return <Navigate to="/login" replace />;
  if (error) return <main><p className="error">{error}</p></main>;
  if (!orders) return <main><p className="muted">Loading…</p></main>;

  return (
    <main>
      <h1>Your orders</h1>
      {orders.length === 0 && <p className="muted">You haven’t placed any orders yet.</p>}
      {orders.map((o) => (
        <div className="order" key={o._id}>
          <div className="row between">
            <strong>{new Date(o.createdAt).toLocaleDateString()}</strong>
            <span className="badge">{o.status}</span>
          </div>
          {o.items.map((i) => <div key={i.product} className="muted">{i.qty} × {i.name}</div>)}
          <p><strong>${o.total.toFixed(2)}</strong></p>
        </div>
      ))}
    </main>
  );
}
