import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Alert } from '../../components/common.jsx';

/** Create (`/seller/products/new`) or edit (`/seller/products/:id/edit`) a product. */
export default function ProductForm() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState({
    title: '', description: '', price: '', category: '', stock: '', tags: '', images: '', city: user.city || '',
    delivery_available: true, pickup_available: false, pickup_address: '', delivery_fee: '0', is_active: true,
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    api.sellerProduct(id).then(({ product: p }) => setF({
      ...p, tags: (p.tags || []).join(', '), images: (p.images || []).join('\n'),
      price: String(p.price), stock: String(p.stock), delivery_fee: String(p.delivery_fee ?? 0),
    })).catch((e) => setError(e.message));
  }, [id]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const body = {
      title: f.title, description: f.description, category: f.category, city: f.city,
      price: Number(f.price), stock: Number(f.stock), delivery_fee: Number(f.delivery_fee || 0),
      tags: f.tags.split(',').map((t) => t.trim()).filter(Boolean),
      images: f.images.split('\n').map((t) => t.trim()).filter(Boolean),
      delivery_available: f.delivery_available, pickup_available: f.pickup_available,
      pickup_address: f.pickup_available ? f.pickup_address : '', is_active: f.is_active,
    };
    try {
      await (id ? api.updateProduct(id, body) : api.createProduct(body));
      navigate('/seller/products');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form className="card form narrow" onSubmit={submit}>
      <h1>{id ? 'Edit product' : 'New product'}</h1>
      <Alert>{error}</Alert>
      <label>Title<input required minLength={2} value={f.title} onChange={set('title')} /></label>
      <label>Description<textarea rows="4" value={f.description} onChange={set('description')} /></label>
      <div className="row">
        <label>Price ($)<input type="number" step="0.01" min="0.01" required value={f.price} onChange={set('price')} /></label>
        <label>Stock<input type="number" min="0" step="1" required value={f.stock} onChange={set('stock')} /></label>
      </div>
      <div className="row">
        <label>Category<input required value={f.category} onChange={set('category')} placeholder="e.g. Kitchen" /></label>
        <label>City<input value={f.city} onChange={set('city')} /></label>
      </div>
      <label>Tags (comma separated)<input value={f.tags} onChange={set('tags')} /></label>
      <label>Image URLs (one per line)<textarea rows="3" value={f.images} onChange={set('images')} /></label>

      <fieldset>
        <legend>Fulfilment</legend>
        <label className="check"><input type="checkbox" checked={f.delivery_available} onChange={set('delivery_available')} /> Offer delivery</label>
        {f.delivery_available && <label>Delivery fee ($)<input type="number" step="0.01" min="0" value={f.delivery_fee} onChange={set('delivery_fee')} /></label>}
        <label className="check"><input type="checkbox" checked={f.pickup_available} onChange={set('pickup_available')} /> Offer pickup</label>
        {f.pickup_available && <label>Pickup address<input required value={f.pickup_address} onChange={set('pickup_address')} /></label>}
      </fieldset>

      <label className="check"><input type="checkbox" checked={f.is_active} onChange={set('is_active')} /> Visible in the store</label>
      <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button>
    </form>
  );
}
