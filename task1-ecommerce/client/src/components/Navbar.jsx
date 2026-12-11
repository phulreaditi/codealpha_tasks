import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  return (
    <header className="nav">
      <Link to="/" className="brand">Thread &amp; Tin</Link>
      <nav>
        <Link to="/cart">Cart ({count})</Link>
        {user ? (
          <>
            {user.role === 'admin' && <Link to="/admin">Admin</Link>}
            <Link to="/orders">Orders</Link>
            <button className="link" onClick={logout}>Log out ({user.name.split(' ')[0]})</button>
          </>
        ) : (
          <>
            <Link to="/login">Log in</Link>
            <Link to="/register">Sign up</Link>
          </>
        )}
      </nav>
    </header>
  );
}
