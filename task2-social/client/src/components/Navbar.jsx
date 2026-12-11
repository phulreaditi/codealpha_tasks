import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  return (
    <header className="nav">
      <Link to="/" className="brand">Huddle</Link>
      <nav>
        <Link to="/search">Find people</Link>
        {user ? (
          <>
            <Link to={`/u/${user.username}`}>My profile</Link>
            <button className="link" onClick={logout}>Log out</button>
          </>
        ) : (
          <>
            <Link to="/login">Log in</Link>
            <Link to="/register" className="btn small">Join</Link>
          </>
        )}
      </nav>
    </header>
  );
}
