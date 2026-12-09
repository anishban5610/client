import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../api.js';
import { useToast } from '../context/ToastContext.jsx';
import { Alert, StatusBadge, money, when } from '../components/common.jsx';

function ReviewForm({ productId, onDone }) {
  const toast = useToast();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [msg, setMsg] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.addReview(productId, { rating, comment });
      setMsg('Thanks for your review!');
      toast.success('Review submitted');
      onDone?.();
    } catch (err) {
      setMsg(err.message);
      toast.error(err.message);
    }
  };
  return (
    <form className="row review-form" onSubmit={submit}>
      <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
        {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}★</option>)}
      </select>
      <input placeholder="Comment (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
      <button className="btn btn-ghost">Review</button>
      {msg && <small className="muted">{msg}</small>}
    </form>
  );
}

export default function Orders() {
  const location = useLocation();
  const toast = useToast();
  const [cancelling, setCancelling] = useState('');
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    api.orders().then((r) => setOrders(r.orders)).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const cancel = async (id) => {
    if (!window.confirm('Cancel this order?')) return;
    setCancelling(id);
    try { await api.cancelOrder(id); toast.success('Order cancelled'); setError(''); load(); } catch (e) { setError(e.message); toast.error(e.message); } finally { setCancelling(''); }
  };

  return (
    <div>
      <h1>My orders</h1>
      {location.state?.placed && <Alert kind="success">Order placed! Pay in cash when you receive it.</Alert>}
      <Alert>{error}</Alert>
      {loading && <p className="muted">Loading…</p>}
      {!loading && !orders.length && <p className="muted">No orders yet. <Link to="/">Go shopping</Link></p>}
      {orders.map((o) => (
        <article key={o.id} className="card order">
          <div className="row between">
            <div><strong>{o.order_number}</strong> <span className="muted">· {when(o.created_at)} · {o.seller_name}</span></div>
            <StatusBadge status={o.status} />
          </div>
          {o.items.map((i) => (
            <div key={i.product_id} className="order-line">
              <span>{i.quantity} × <Link to={`/product/${i.product_id}`}>{i.title}</Link></span>
              <span>{money(i.line_total)}</span>
              {o.status === 'delivered' && <ReviewForm productId={i.product_id} />}
            </div>
          ))}
          <div className="row between muted">
            <span>
              {o.fulfillment === 'delivery'
                ? `🚚 Deliver to ${o.delivery_address.line1}, ${o.delivery_address.city}`
                : `🏬 Pickup at ${o.pickup_address}`}
            </span>
            <span>Payment: cash — {o.payment.status === 'paid' ? 'paid ✓' : 'due on receipt'}</span>
          </div>
          <div className="row between">
            <span className="muted">Items {money(o.subtotal)} + delivery {money(o.delivery_fee)}</span>
            <strong>Total {money(o.total)}</strong>
          </div>
          {o.status === 'cancelled' && (
            <Alert>{o.cancelled_by === 'store' ? `Cancelled by the store${o.cancel_reason ? `. Reason: ${o.cancel_reason}` : '.'}` : 'You cancelled this order.'}</Alert>
          )}
          {['placed', 'confirmed'].includes(o.status) && <button className="btn btn-danger" disabled={cancelling === o.id} onClick={() => cancel(o.id)}>{cancelling === o.id ? 'Cancelling…' : 'Cancel order'}</button>}
        </article>
      ))}
    </div>
  );
}
