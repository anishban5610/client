import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { Alert, money, statusLabel } from '../../components/common.jsx';

export default function SellerDashboard() {
  const [s, setS] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.sellerStats().then(setS).catch((e) => setError(e.message)); }, []);

  if (!s) return error ? <Alert>{error}</Alert> : <p className="muted">Loading…</p>;
  const open = s.orders_by_status.placed + s.orders_by_status.confirmed + s.orders_by_status.out_for_delivery + s.orders_by_status.ready_for_pickup;

  return (
    <div>
      <div className="row between"><h1>Seller dashboard</h1><Link className="btn" to="/seller/products/new">+ Add product</Link></div>
      <div className="stats">
        <div className="card stat"><small>Cash collected</small><strong>{money(s.revenue_collected)}</strong></div>
        <div className="card stat"><small>Cash pending (open orders)</small><strong>{money(s.cash_pending)}</strong></div>
        <div className="card stat"><small>Open orders</small><strong>{open}</strong></div>
        <div className="card stat"><small>Active products</small><strong>{s.active_products}</strong></div>
        <div className="card stat"><small>Out of stock</small><strong>{s.out_of_stock}</strong></div>
      </div>
      <div className="two">
        <section className="card">
          <h3>Orders by status</h3>
          {Object.entries(s.orders_by_status).map(([k, v]) => <div key={k} className="row between"><span>{statusLabel(k)}</span><strong>{v}</strong></div>)}
          <Link to="/seller/orders">Manage orders →</Link>
        </section>
        <section className="card">
          <h3>Low stock</h3>
          {!s.low_stock.length && <p className="muted">Nothing running low 🎉</p>}
          {s.low_stock.map((p) => <div key={p.id} className="row between"><Link to={`/seller/products/${p.id}/edit`}>{p.title}</Link><strong className="bad">{p.stock} left</strong></div>)}
        </section>
      </div>
    </div>
  );
}
