import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import PaletteSwitcher from './components/PaletteSwitcher.jsx';
import { useAuth } from './context/AuthContext.jsx';
import Browse from './pages/Browse.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import Orders from './pages/Orders.jsx';
import Profile from './pages/Profile.jsx';
import SellerDashboard from './pages/seller/Dashboard.jsx';
import SellerProducts from './pages/seller/Products.jsx';
import ProductForm from './pages/seller/ProductForm.jsx';
import SellerOrders from './pages/seller/Orders.jsx';
import SellerOrderDetail from './pages/seller/OrderDetail.jsx';

/** Route guard: redirects to /login when logged out, home when the role is wrong. */
function Protected({ role }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <p className="center muted">Loading…</p>;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return <Outlet />;
}

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Browse />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route element={<Protected />}>
            <Route path="/profile" element={<Profile />} />
          </Route>
          <Route element={<Protected role="buyer" />}>
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/orders" element={<Orders />} />
          </Route>
          <Route element={<Protected role="admin" />}>
            <Route path="/seller" element={<SellerDashboard />} />
            <Route path="/seller/products" element={<SellerProducts />} />
            <Route path="/seller/products/new" element={<ProductForm />} />
            <Route path="/seller/products/:id/edit" element={<ProductForm />} />
            <Route path="/seller/orders" element={<SellerOrders />} />
            <Route path="/seller/orders/:id" element={<SellerOrderDetail />} />
          </Route>
          <Route path="*" element={<p className="center muted">Page not found.</p>} />
        </Routes>
      </main>
      {import.meta.env.DEV && <PaletteSwitcher />}
      <footer className="footer no-print">Marketly · Cash on delivery · Delivery or pickup</footer>
    </>
  );
}
