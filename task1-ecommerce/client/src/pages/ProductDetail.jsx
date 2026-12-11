import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useCart } from '../context/CartContext';

export default function ProductDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { add } = useCart();
  const [p, setP] = useState(null);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => { api(`/products/${id}`).then(setP).catch((e) => setError(e.message)); }, [id]);

  if (error) return <main><p className="error">{error}</p></main>;
  if (!p) return <main><p className="muted">Loading…</p></main>;

  return (
    <main className="detail">
      <img src={p.image} alt={p.name} />
      <div>
        <h1>{p.name}</h1>
        <p className="price">${p.price.toFixed(2)}</p>
        <p>{p.description}</p>
        <p className="muted">{p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}</p>
        {p.stock > 0 && (
          <div className="row">
            <input type="number" min="1" max={p.stock} value={qty}
              onChange={(e) => setQty(Math.max(1, Math.min(p.stock, Number(e.target.value) || 1)))} />
            <button className="btn" onClick={() => { add(p, qty); nav('/cart'); }}>Add to cart</button>
          </div>
        )}
      </div>
    </main>
  );
}
