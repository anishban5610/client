import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();

  const out = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="nav">
      <div className="container nav-inner">
        <Link to="/" className="brand">Marketly</Link>
        <nav className="nav-links">
          <NavLink to="/" end>Shop</NavLink>
          {user?.role === 'buyer' && (
            <>
              <NavLink to="/orders">My orders</NavLink>
              <NavLink to="/cart">Cart{cart.item_count > 0 && <span className="pill">{cart.item_count}</span>}</NavLink>
            </>
          )}
          {user?.role === 'seller' && (
            <>
              <NavLink to="/seller" end>Dashboard</NavLink>
              <NavLink to="/seller/products">Products</NavLink>
              <NavLink to="/seller/orders">Orders</NavLink>
            </>
          )}
        </nav>
        <div className="nav-right">
          {user ? (
            <>
              <Link to="/profile" className="muted">{user.name} <small>({user.role})</small></Link>
              <button className="btn btn-ghost" onClick={out}>Log out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost">Log in</Link>
              <Link to="/register" className="btn">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
