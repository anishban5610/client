import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Alert, StatusBadge, money, statusLabel, when } from '../../components/common.jsx';

const ACTION = {
  confirmed: 'Confirm order', out_for_delivery: 'Out for delivery', ready_for_pickup: 'Ready for pickup',
  delivered: 'Mark delivered & cash received', cancelled: 'Cancel',
};
const FILTERS = ['', 'placed', 'confirmed', 'out_for_delivery', 'ready_for_pickup', 'delivered', 'cancelled'];

export default function SellerOrders() {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('');
  const toast = useToast();
  const [error, setError] = useState('');
  const [cancel, setCancel] = useState(null); // { id, reason, needsReason }
  const [busyId, setBusyId] = useState('');
  const load = useCallback(() => {
    api.sellerOrders({ status }).then((r) => setOrders(r.orders)).catch((e) => setError(e.message));
  }, [status]);
  useEffect(load, [load]);

  const move = async (o, next, note) => {
    setBusyId(o.id);
    try {
      await api.setOrderStatus(o.id, next, note);
      setError('');
      setCancel(null);
      toast.success(next === 'cancelled' ? `Order ${o.order_number} cancelled; the buyer was notified` : `${ACTION[next]} ✓ ${o.order_number}`);
      load();
    } catch (e) {
      setError(e.message);
      toast.error(e.message);
    } finally {
      setBusyId('');
    }
  };
  // After confirming, cancelling needs a reason the buyer will see.
  const startCancel = (o) => setCancel({ id: o.id, reason: '', needsReason: o.status !== 'placed' });

  return (
    <div>
      <div className="row between">
        <h1>Orders</h1>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          {FILTERS.map((s) => <option key={s} value={s}>{s ? statusLabel(s) : 'All statuses'}</option>)}
        </select>
      </div>
      <Alert>{error}</Alert>
      {!orders.length && <p className="muted">No orders.</p>}
      {orders.map((o) => (
        <article key={o.id} className="card order">
          <div className="row between">
            <div><strong>{o.order_number}</strong> <span className="muted">· {when(o.created_at)}</span></div>
            <StatusBadge status={o.status} />
          </div>
          <div><strong>{o.buyer_name}</strong> · {o.buyer_phone}</div>
          <div className="muted">
            {o.fulfillment === 'delivery'
              ? `🚚 ${o.delivery_address.full_name}, ${o.delivery_address.line1}${o.delivery_address.line2 ? ', ' + o.delivery_address.line2 : ''}, ${o.delivery_address.city} ${o.delivery_address.postal_code}`
              : '🏬 Customer pickup'}
          </div>
          {o.items.map((i) => <div key={i.product_id} className="order-line"><span>{i.quantity} × {i.title}</span><span>{money(i.line_total)}</span></div>)}
          {o.notes && <div className="muted">Note: {o.notes}</div>}
          <div className="row between">
            <span className="muted">Cash {o.payment.status === 'paid' ? 'received ✓' : 'to collect'}</span>
            <strong>Total {money(o.total)}</strong>
          </div>
          <div className="row">
            {(o.next_statuses || []).map((n) => (
              <button key={n} className={`btn ${n === 'cancelled' ? 'btn-danger' : ''}`} disabled={busyId === o.id}
                onClick={() => (n === 'cancelled' ? startCancel(o) : move(o, n))}>{busyId === o.id && n !== 'cancelled' ? 'Updating…' : ACTION[n]}</button>
            ))}
          </div>
          {cancel?.id === o.id && (
            <form className="card form cancel-form" onSubmit={(e) => { e.preventDefault(); move(o, 'cancelled', cancel.reason.trim()); }}>
              <label>
                Reason for cancelling {cancel.needsReason ? '(required, shown to the buyer)' : '(optional, shown to the buyer)'}
                <textarea rows="2" autoFocus required={cancel.needsReason} minLength={cancel.needsReason ? 3 : undefined} maxLength={300}
                  value={cancel.reason} onChange={(e) => setCancel({ ...cancel, reason: e.target.value })} />
              </label>
              <div className="row">
                <button className="btn btn-danger" disabled={busyId === o.id}>{busyId === o.id ? 'Cancelling…' : 'Cancel order & notify buyer'}</button>
                <button type="button" className="btn btn-ghost" onClick={() => setCancel(null)}>Keep order</button>
              </div>
            </form>
          )}
        </article>
      ))}
    </div>
  );
}
