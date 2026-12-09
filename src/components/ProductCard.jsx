import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { Fulfillment, Img, Stars, money } from './common.jsx';

/** Card used in the shop grid. */
export default function ProductCard({ product: p }) {
  const { user } = useAuth();
  const { add } = useCart();
  const navigate = useNavigate();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);

  const onAdd = async () => {
    if (!user) return navigate('/login', { state: { from: `/product/${p.id}` } });
    setBusy(true);
    try {
      await add(p.id, 1);
      toast.success(`Added to cart: ${p.title}`);
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="card product-card">
      <Link to={`/product/${p.id}`}><Img src={p.images?.[0]} alt={p.title} /></Link>
      <div className="card-body">
        <small className="muted">{p.category} · {p.city || 'Anywhere'}</small>
        <h3><Link to={`/product/${p.id}`}>{p.title}</Link></h3>
        <Stars value={p.rating_avg} count={p.rating_count} />
        <Fulfillment delivery={p.delivery_available} pickup={p.pickup_available} />
        <div className="row between">
          <strong className="price">{money(p.price)}</strong>
          {p.stock > 0 ? <small className="ok">{p.stock} in stock</small> : <small className="bad">Out of stock</small>}
        </div>
        <small className="muted">by {p.seller_name}</small>
        {user?.role !== 'admin' && (
          <button className="btn btn-block" disabled={p.stock < 1 || busy} onClick={onAdd}>{busy ? 'Adding…' : added ? '✓ Added to cart' : 'Add to cart'}</button>
        )}
      </div>
    </article>
  );
}
