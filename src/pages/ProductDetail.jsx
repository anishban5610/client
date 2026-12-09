import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import QtyStepper, { useCartQty } from '../components/QtyStepper.jsx';
import { Alert, Fulfillment, Img, Stars, money, when } from '../components/common.jsx';

export default function ProductDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { add } = useCart();
  const navigate = useNavigate();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const inCart = useCartQty(id);
  const [p, setP] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [qty, setQty] = useState(1);
  const [img, setImg] = useState(0);
  const [msg, setMsg] = useState({ kind: 'error', text: '' });

  useEffect(() => {
    api.product(id).then((r) => setP(r.product)).catch((e) => setMsg({ kind: 'error', text: e.message }));
    api.reviews(id).then((r) => setReviews(r.reviews)).catch(() => {});
  }, [id]);

  if (!p) return msg.text ? <Alert>{msg.text}</Alert> : <p className="muted">Loading…</p>;

  const onAdd = async () => {
    if (!user) return navigate('/login', { state: { from: `/product/${id}` } });
    setAdding(true);
    try {
      await add(p.id, qty);
      toast.success(`Added to cart: ${qty} × ${p.title}`);
      setMsg({ kind: 'success', text: '✓ Added to your cart.' });
    } catch (e) {
      toast.error(e.message);
      setMsg({ kind: 'error', text: e.message });
    } finally {
      setAdding(false);
    }
  };

  return (
    <div>
      <div className="detail">
        <div>
          <Img src={p.images?.[img]} alt={p.title} className="detail-img" />
          {p.images?.length > 1 && (
            <div className="thumbs">
              {p.images.map((u, i) => <button key={u} className={i === img ? 'active' : ''} onClick={() => setImg(i)}><Img src={u} alt="" /></button>)}
            </div>
          )}
        </div>
        <div className="detail-info">
          <small className="muted">{p.category}</small>
          <h1>{p.title}</h1>
          <Stars value={p.rating_avg} count={p.rating_count} />
          <p className="price big">{money(p.price)}</p>
          <p>{p.description}</p>
          <p><Fulfillment delivery={p.delivery_available} pickup={p.pickup_available} /></p>
          {p.delivery_available && <p className="muted">Delivery fee: {p.delivery_fee ? money(p.delivery_fee) : 'Free'}</p>}
          {p.pickup_available && <p className="muted">Pickup at: {p.pickup_address}</p>}
          <p className="muted">Sold by <strong>{p.seller_name}</strong>{p.city && ` · ${p.city}`}</p>
          <p className="muted">💵 Pay with cash on delivery / at pickup</p>
          <p>{p.stock > 0 ? <span className="ok">{p.stock} in stock</span> : <span className="bad">Out of stock</span>}</p>

          {user?.role !== 'admin' && p.stock > 0 && (
            inCart > 0 ? (
              <div className="row">
                <QtyStepper product={p} quantity={inCart} />
                <span className="ok">✓ In your cart</span>
              </div>
            ) : (
              <div className="row">
                <input type="number" min="1" max={p.stock} value={qty} className="qty"
                  onChange={(e) => setQty(Math.max(1, Math.min(p.stock, Number(e.target.value) || 1)))} />
                <button className="btn" disabled={adding} onClick={onAdd}>{adding ? 'Adding…' : 'Add to cart'}</button>
              </div>
            )
          )}
          <Alert kind={msg.kind}>{msg.text}</Alert>
        </div>
      </div>

      <section className="reviews">
        <h2>Reviews</h2>
        {!reviews.length && <p className="muted">No reviews yet. Buyers can review after their order is delivered.</p>}
        {reviews.map((r) => (
          <div key={r.id} className="card review">
            <Stars value={r.rating} /> <strong>{r.user_name}</strong> <small className="muted">{when(r.updated_at || r.created_at)}{r.updated_at && r.updated_at !== r.created_at ? ' (edited)' : ''}</small>
            <p>{r.comment}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
