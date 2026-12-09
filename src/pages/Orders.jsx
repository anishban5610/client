import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../api.js';
import { useToast } from '../context/ToastContext.jsx';
import { Alert, Stars, StatusBadge, Tracking, money, when } from '../components/common.jsx';

/** One review per product: shows the saved review with an Edit button, or a form to write it. */
function ReviewBox({ productId, review, onSaved }) {
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(review?.rating || 5);
  const [comment, setComment] = useState(review?.comment || '');
  const [busy, setBusy] = useState(false);

  const startEdit = () => { setRating(review.rating); setComment(review.comment || ''); setEditing(true); };
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { review: saved } = await api.addReview(productId, { rating, comment });
      onSaved(saved);
      setEditing(false);
      toast.success(review ? 'Review updated ✓' : 'Review submitted ✓');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (review && !editing) {
    return (
      <div className="review-saved">
        <Stars value={review.rating} /> <small className="muted">Your review{review.edited ? ' (edited)' : ''}</small>
        {review.comment && <p>{review.comment}</p>}
        <button className="link" onClick={startEdit}>Edit review</button>
      </div>
    );
  }
  return (
    <form className="row review-form" onSubmit={submit}>
      <select value={rating} onChange={(e) => setRating(Number(e.target.value))} aria-label="Rating">
        {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}★</option>)}
      </select>
      <input placeholder="Comment (optional)" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={2000} />
      <button className="btn btn-ghost" disabled={busy}>{busy ? 'Saving…' : review ? 'Save changes' : 'Submit review'}</button>
      {review && <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>Cancel</button>}
    </form>
  );
}

const STEP_OF = { placed: 0, confirmed: 1, shipped: 2, out_for_delivery: 2, ready_for_pickup: 2, delivered: 3 };

/** Four-step progress bar (placed → confirmed → shipped/ready → delivered). */
function OrderProgress({ order }) {
  const steps = ['Placed', 'Confirmed', order.fulfillment === 'delivery' ? 'Shipped' : 'Ready for pickup', 'Delivered'];
  const at = STEP_OF[order.status] ?? 0;
  return (
    <ol className="progress" aria-label={`Order progress: ${steps[at]}`}>
      {steps.map((label, i) => (
        <li key={label} className={i < at ? 'done' : i === at ? 'now' : ''}><span className="dot">{i < at ? '✓' : i + 1}</span><span className="lbl">{label}</span></li>
      ))}
    </ol>
  );
}

export default function Orders() {
  const location = useLocation();
  const toast = useToast();
  const [cancelling, setCancelling] = useState('');
  const [reviews, setReviews] = useState({}); // product_id -> my review
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    api.orders().then((r) => setOrders(r.orders)).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);
  useEffect(() => {
    api.myReviews().then((r) => setReviews(Object.fromEntries(r.reviews.map((x) => [x.product_id, x])))).catch(() => {});
  }, []);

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
          <div className="order-head">
            <div><strong>{o.order_number}</strong><small>{when(o.created_at)} · {o.seller_name}</small></div>
            <StatusBadge status={o.status} />
          </div>
          <div className="order-body">
          {o.status !== 'cancelled' && <OrderProgress order={o} />}
          {o.items.map((i) => (
            <div key={i.product_id} className="order-line">
              <span>{i.quantity} × <Link to={`/product/${i.product_id}`}>{i.title}</Link></span>
              <span>{money(i.line_total)}</span>
              {o.status === 'delivered' && <ReviewBox productId={i.product_id} review={reviews[i.product_id]} onSaved={(rv) => setReviews((m) => ({ ...m, [i.product_id]: rv }))} />}
            </div>
          ))}
          <div className="row between muted order-meta">
            <span>
              {o.fulfillment === 'delivery'
                ? `🚚 Deliver to ${o.delivery_address.line1}, ${o.delivery_address.city}`
                : `🏬 Pickup at ${o.pickup_address}`}
            </span>
            <span>Payment: cash — {o.payment.status === 'paid' ? 'paid ✓' : 'due on receipt'}</span>
          </div>
          <div className="row between order-total">
            <span className="muted">Items {money(o.subtotal)} + delivery {money(o.delivery_fee)}</span>
            <strong>Total {money(o.total)}</strong>
          </div>
          <Tracking order={o} />
          {o.status === 'cancelled' && (
            <Alert>{o.cancelled_by === 'store' ? `Cancelled by the store${o.cancel_reason ? `. Reason: ${o.cancel_reason}` : '.'}` : 'You cancelled this order.'}</Alert>
          )}
          {['placed', 'confirmed'].includes(o.status) && <button className="btn btn-danger" disabled={cancelling === o.id} onClick={() => cancel(o.id)}>{cancelling === o.id ? 'Cancelling…' : 'Cancel order'}</button>}
          </div>
        </article>
      ))}
    </div>
  );
}
