import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Alert, Img, money } from '../../components/common.jsx';

export default function SellerProducts() {
  const [items, setItems] = useState([]);
  const toast = useToast();
  const [error, setError] = useState('');
  const load = useCallback(() => { api.sellerProducts().then((r) => setItems(r.items)).catch((e) => setError(e.message)); }, []);
  useEffect(load, [load]);

  const fail = (e) => { setError(e.message); toast.error(e.message); };
  const toggle = (p) => api.updateProduct(p.id, { is_active: !p.is_active })
    .then(() => { toast.success(p.is_active ? `Hidden: ${p.title}` : `Now visible: ${p.title}`); load(); }).catch(fail);
  const remove = (p) => window.confirm(`Remove "${p.title}" from the store?`) && api.deleteProduct(p.id)
    .then(() => { toast.success(`Removed: ${p.title}`); load(); }).catch(fail);

  return (
    <div>
      <div className="row between"><h1>My products</h1><Link className="btn" to="/seller/products/new">+ Add product</Link></div>
      <Alert>{error}</Alert>
      {!items.length && <p className="muted">You have no products yet.</p>}
      <div className="table card">
        {items.map((p) => (
          <div key={p.id} className={`line ${p.is_active ? '' : 'inactive'}`}>
            <Img src={p.images?.[0]} alt="" className="thumb" />
            <div className="grow"><strong>{p.title}</strong><div className="muted">{p.category} · {money(p.price)} · {p.delivery_available ? '🚚' : ''}{p.pickup_available ? '🏬' : ''}</div></div>
            <span className={p.stock === 0 ? 'bad' : ''}>{p.stock} in stock</span>
            <span className="muted">{p.sold_count} sold</span>
            {!p.is_active && <span className="badge badge-cancelled">Hidden</span>}
            <Link to={`/seller/products/${p.id}/edit`}>Edit</Link>
            <button className="link" onClick={() => toggle(p)}>{p.is_active ? 'Hide' : 'Show'}</button>
            {p.is_active && <button className="link bad" onClick={() => remove(p)}>Remove</button>}
          </div>
        ))}
      </div>
    </div>
  );
}
