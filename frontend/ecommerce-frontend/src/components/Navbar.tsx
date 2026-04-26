import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        <span className="brand-icon">◈</span> TeamStore
      </Link>
      <div className="navbar-links">
        <Link to="/">Shop</Link>
        {user && <Link to="/cart">Cart</Link>}
        {user && <Link to="/orders">Orders</Link>}
        {user && <Link to="/recommended">For You</Link>}
        {isAdmin && <Link to="/admin">Admin</Link>}
      </div>
      <div className="navbar-auth">
        {user ? (
          <div className="user-menu">
            <span className="username">👤 {user.firstName}</span>
            <button onClick={handleLogout} className="btn-logout">Logout</button>
          </div>
        ) : (
          <div className="auth-buttons">
            <Link to="/login" className="btn-nav-login">Login</Link>
            <Link to="/register" className="btn-nav-register">Register</Link>
          </div>
        )}
      </div>
    </nav>
  );
}
