import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Alert, StatusBadge, Tracking, money, statusLabel, when } from '../../components/common.jsx';

const ACTION = {
  confirmed: 'Confirm order', shipped: 'Mark as shipped', ready_for_pickup: 'Ready for pickup',
  delivered: 'Mark delivered & cash received', cancelled: 'Cancel',
};
const STOCK_LABEL = { in_stock: 'In stock', low_stock: 'Low stock', out_of_stock: 'Out of stock', removed: 'Removed' };

/** First time the order reached `status`, from its history. */
const timeOf = (o, status) => o.status_history?.find((h) => h.status === status)?.at;

/** One order: details, status actions, and a printable receipt (no photos). */
export default function SellerOrderDetail() {
  const { id } = useParams();
  const toast = useToast();
  const [o, setO] = useState(null);
  const [store, setStore] = useState(null);
  const [error, setError] = useState('');
  const [cancel, setCancel] = useState(null);
  const [ship, setShip] = useState(null); // { tracking }
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api.order(id).then((r) => setO(r.order)).catch((e) => setError(e.message)), [id]);
  useEffect(() => { load(); api.store().then(setStore).catch(() => {}); }, [load]);

  if (!o) return error ? <Alert>{error}</Alert> : <p className="muted">Loading…</p>;

  const move = async (next, note, tracking) => {
    setBusy(true);
    try {
      await api.setOrderStatus(o.id, next, note, tracking);
      await load(); // refresh status, history and live stock
      setCancel(null);
      setShip(null);
      setError('');
      toast.success(next === 'cancelled' ? 'Order cancelled; the buyer was notified' : next === 'shipped' ? 'Marked as shipped; the buyer was notified ✓' : `${ACTION[next]} ✓`);
    } catch (e) {
      setError(e.message);
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const addr = o.delivery_address;
  const printNow = () => { window.print(); };

  return (
    <div>
      <div className="screen-only">
        <p><Link to="/seller/orders">← All orders</Link></p>
        <div className="row between">
          <h1>{o.order_number}</h1>
          <div className="row"><StatusBadge status={o.status} /><button className="btn btn-ghost" onClick={printNow}>🖨 Print receipt</button></div>
        </div>
        <Alert>{error}</Alert>

        <section className="card order">
          <h3>Buyer</h3>
          <div><strong>{o.buyer.name}</strong>{o.buyer.username && <span className="muted"> · @{o.buyer.username}</span>}</div>
          <div className="muted">📞 {o.buyer.phone}{o.buyer.email && ` · ✉ ${o.buyer.email}`}</div>
          <div>{o.fulfillment === 'delivery'
            ? `🚚 ${addr.full_name}, ${addr.line1}${addr.line2 ? ', ' + addr.line2 : ''}, ${addr.city}${addr.state ? ', ' + addr.state : ''} ${addr.postal_code}`
            : '🏬 Customer pickup'}</div>
          {o.notes && <div className="muted">Note: {o.notes}</div>}
        </section>

        <section className="card order">
          <h3>Items &amp; inventory</h3>
          {o.items.map((i) => (
            <div key={i.product_id} className="order-line">
              <span>{i.quantity} × {i.title}</span>
              <span className={i.stock_status === 'in_stock' ? 'ok' : 'bad'}>
                {i.current_stock === null ? 'Product removed' : `${i.current_stock} left · ${STOCK_LABEL[i.stock_status]}`}
              </span>
              <span>{money(i.line_total)}</span>
            </div>
          ))}
          <div className="row between muted"><span>Items</span><span>{money(o.subtotal)}</span></div>
          <div className="row between muted"><span>Delivery</span><span>{money(o.delivery_fee)}</span></div>
          <div className="row between"><span className="muted">Cash {o.payment.status === 'paid' ? 'received ✓' : 'to collect'}</span><strong>Total {money(o.total)}</strong></div>
        </section>

        {o.tracking && <section className="card order"><h3>Tracking</h3><Tracking order={o} /></section>}
        <section className="card order">
          <h3>Timeline</h3>
          {o.status_history.map((h, i) => (
            <div key={i} className="row between"><span>{statusLabel(h.status)}{h.note && <span className="muted"> — {h.note}</span>}</span><span className="muted">{when(h.at)}</span></div>
          ))}
        </section>

        {(o.next_statuses || []).length > 0 && (
          <div className="row">
            {o.next_statuses.map((n) => (
              <button key={n} className={`btn ${n === 'cancelled' ? 'btn-danger' : ''}`} disabled={busy}
                onClick={() => (n === 'cancelled' ? (setShip(null), setCancel({ reason: '', needsReason: o.status !== 'placed' })) : n === 'shipped' ? (setCancel(null), setShip({ tracking: '' })) : move(n))}>
                {busy && n !== 'cancelled' && n !== 'shipped' ? 'Updating…' : ACTION[n]}
              </button>
            ))}
          </div>
        )}
        {ship && (
          <form className="card form" onSubmit={(e) => { e.preventDefault(); move('shipped', undefined, ship.tracking.trim()); }}>
            <label>
              Tracking number or tracking link (required, shown to the buyer)
              <input autoFocus required maxLength={300} value={ship.tracking} placeholder="e.g. 1Z999AA10123456784 or https://track.example.com/..."
                onChange={(e) => setShip({ tracking: e.target.value })} />
            </label>
            <div className="row">
              <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Mark as shipped & notify buyer'}</button>
              <button type="button" className="btn btn-ghost" onClick={() => setShip(null)}>Back</button>
            </div>
          </form>
        )}
        {cancel && (
          <form className="card form cancel-form" onSubmit={(e) => { e.preventDefault(); move('cancelled', cancel.reason.trim()); }}>
            <label>
              Reason for cancelling {cancel.needsReason ? '(required, shown to the buyer)' : '(optional, shown to the buyer)'}
              <textarea rows="2" autoFocus required={cancel.needsReason} minLength={cancel.needsReason ? 3 : undefined} maxLength={300}
                value={cancel.reason} onChange={(e) => setCancel({ ...cancel, reason: e.target.value })} />
            </label>
            <div className="row">
              <button className="btn btn-danger" disabled={busy}>{busy ? 'Cancelling…' : 'Cancel order & notify buyer'}</button>
              <button type="button" className="btn btn-ghost" onClick={() => setCancel(null)}>Keep order</button>
            </div>
          </form>
        )}
        {o.status === 'cancelled' && o.cancel_reason && <Alert>Cancelled. Reason: {o.cancel_reason}</Alert>}
      </div>

      {/* Printed receipt: text only, no photos. Hidden on screen. */}
      <section className="receipt print-only">
        <h2>{store?.name || 'Receipt'}</h2>
        {store && <p>{store.address}<br />{store.phone} · {store.email}</p>}
        <h3>Order receipt — {o.order_number}</h3>
        <table>
          <tbody>
            <tr><th>Status</th><td>{statusLabel(o.status)}</td></tr>
            <tr><th>Placed</th><td>{when(timeOf(o, 'placed') || o.created_at)}</td></tr>
            <tr><th>Confirmed</th><td>{timeOf(o, 'confirmed') ? when(timeOf(o, 'confirmed')) : '—'}</td></tr>
            {timeOf(o, 'shipped') && <tr><th>Shipped</th><td>{when(timeOf(o, 'shipped'))}{o.tracking && ` — tracking: ${o.tracking}`}</td></tr>}
            {timeOf(o, 'ready_for_pickup') && <tr><th>Ready for pickup</th><td>{when(timeOf(o, 'ready_for_pickup'))}</td></tr>}
            {timeOf(o, 'delivered') && <tr><th>Delivered</th><td>{when(timeOf(o, 'delivered'))}</td></tr>}
            {timeOf(o, 'cancelled') && <tr><th>Cancelled</th><td>{when(timeOf(o, 'cancelled'))}{o.cancel_reason && ` — ${o.cancel_reason}`}</td></tr>}
          </tbody>
        </table>
        <h4>Buyer</h4>
        <p>
          {o.buyer.name}{o.buyer.username && ` (@${o.buyer.username})`}<br />
          Phone: {o.buyer.phone}{o.buyer.email && <><br />Email: {o.buyer.email}</>}<br />
          {o.fulfillment === 'delivery'
            ? <>Deliver to: {addr.full_name}, {addr.line1}{addr.line2 && `, ${addr.line2}`}, {addr.city}{addr.state && `, ${addr.state}`} {addr.postal_code}</>
            : <>Pickup at: {o.pickup_address}</>}
          {o.notes && <><br />Note: {o.notes}</>}
        </p>
        <h4>Items</h4>
        <table className="receipt-items">
          <thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th><th>Stock left</th></tr></thead>
          <tbody>
            {o.items.map((i) => (
              <tr key={i.product_id}>
                <td>{i.title}</td><td>{i.quantity}</td><td>{money(i.price)}</td><td>{money(i.line_total)}</td>
                <td>{i.current_stock === null ? 'removed' : `${i.current_stock} (${STOCK_LABEL[i.stock_status]})`}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="receipt-total">
          Items: {money(o.subtotal)} · Delivery: {money(o.delivery_fee)}<br />
          <strong>Total: {money(o.total)}</strong><br />
          Payment: cash — {o.payment.status === 'paid' ? `received ${when(o.payment.paid_at)}` : 'to be collected'}
        </p>
        <p className="muted">Printed {when(new Date().toISOString())}</p>
      </section>
    </div>
  );
}
