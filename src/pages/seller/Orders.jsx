import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { Alert, StatusBadge, money, statusLabel, when } from '../../components/common.jsx';

const FILTERS = ['', 'placed', 'confirmed', 'out_for_delivery', 'ready_for_pickup', 'delivered', 'cancelled'];

/** Orders received: one row per order; each opens its own page. */
export default function SellerOrders() {
  const [orders, setOrders] = useState(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setOrders(null);
    api.sellerOrders({ status }).then((r) => setOrders(r.orders)).catch((e) => setError(e.message));
  }, [status]);

  return (
    <div>
      <div className="row between">
        <h1>Orders received</h1>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          {FILTERS.map((s) => <option key={s} value={s}>{s ? statusLabel(s) : 'All statuses'}</option>)}
        </select>
      </div>
      <Alert>{error}</Alert>
      {!orders && !error && <p className="muted">Loading…</p>}
      {orders && !orders.length && <p className="muted">No orders.</p>}
      {orders?.map((o) => (
        <Link key={o.id} to={`/seller/orders/${o.id}`} className="card order order-link">
          <div className="row between">
            <div><strong>{o.order_number}</strong> <span className="muted">· {when(o.created_at)}</span></div>
            <StatusBadge status={o.status} />
          </div>
          <div className="row between">
            <span>{o.buyer_name} · {o.items.reduce((n, i) => n + i.quantity, 0)} item(s) · {o.fulfillment === 'delivery' ? '🚚 Delivery' : '🏬 Pickup'}</span>
            <strong>{money(o.total)}</strong>
          </div>
          {(o.next_statuses || []).length > 0 && o.status === 'placed' && <small className="bad">Needs your confirmation →</small>}
        </Link>
      ))}
    </div>
  );
}
