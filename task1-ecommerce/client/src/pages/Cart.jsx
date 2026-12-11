import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';

export default function Cart() {
  const { items, setQty, remove, total } = useCart();
  if (items.length === 0)
    return <main><h1>Your cart</h1><p className="muted">Nothing here yet. <Link to="/">Browse products</Link></p></main>;
  return (
    <main>
      <h1>Your cart</h1>
      {items.map((i) => (
        <div className="line" key={i._id}>
          <img src={i.image} alt="" />
          <div className="grow"><strong>{i.name}</strong><div className="muted">${i.price.toFixed(2)}</div></div>
          <input type="number" min="1" max={i.stock} value={i.qty} onChange={(e) => setQty(i._id, Number(e.target.value))} />
          <button className="link" onClick={() => remove(i._id)}>Remove</button>
        </div>
      ))}
      <p className="total">Total: ${total.toFixed(2)}</p>
      <Link to="/checkout" className="btn">Go to checkout</Link>
    </main>
  );
}
