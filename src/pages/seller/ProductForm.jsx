import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Alert } from '../../components/common.jsx';

const CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD;
const PRESET = import.meta.env.VITE_CLOUDINARY_PRESET;
const MAX_IMAGES = 8;
const MAX_BYTES = 5 * 1024 * 1024;

/** Upload one image file to Cloudinary (unsigned preset) and return its https URL. */
async function uploadImage(file) {
  const body = new FormData();
  body.append('file', file);
  body.append('upload_preset', PRESET);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`, { method: 'POST', body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.secure_url) throw new Error(data.error?.message || 'Image upload failed');
  return data.secure_url;
}

/** Create (`/seller/products/new`) or edit (`/seller/products/:id/edit`) a product. */
export default function ProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [f, setF] = useState({
    title: '', description: '', price: '', category: '', stock: '', tags: '', images: '',
    delivery_available: true, pickup_available: false, pickup_address: '', delivery_fee: '0', is_active: true,
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const urls = f.images.split(/\r?\n/).map((t) => t.trim()).filter(Boolean);
  const setUrls = (list) => setF((prev) => ({ ...prev, images: list.join('\n') }));

  const onFiles = async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    setError('');
    if (urls.length + files.length > MAX_IMAGES) return setError(`At most ${MAX_IMAGES} images per product.`);
    const bad = files.find((x) => !x.type.startsWith('image/') || x.size > MAX_BYTES);
    if (bad) return setError(`${bad.name}: must be an image under 5 MB.`);
    setUploading(true);
    try {
      const added = [];
      for (const file of files) added.push(await uploadImage(file));
      setUrls([...urls, ...added]);
      toast.success(`${added.length} photo${added.length > 1 ? 's' : ''} uploaded ✓`);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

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
      title: f.title, description: f.description, category: f.category,
      price: Number(f.price), stock: Number(f.stock), delivery_fee: Number(f.delivery_fee || 0),
      tags: f.tags.split(',').map((t) => t.trim()).filter(Boolean),
      images: f.images.split('\n').map((t) => t.trim()).filter(Boolean),
      delivery_available: f.delivery_available, pickup_available: f.pickup_available,
      pickup_address: f.pickup_available ? f.pickup_address : '', is_active: f.is_active,
    };
    try {
      await (id ? api.updateProduct(id, body) : api.createProduct(body));
      toast.success(id ? 'Product updated ✓' : 'Product added ✓');
      navigate('/seller/products');
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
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
      </div>
      <label>Tags (comma separated)<input value={f.tags} onChange={set('tags')} /></label>
      <div className="form-group">
        <span>Photos</span>
        {urls.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '6px 0' }}>
            {urls.map((u, i) => (
              <div key={u} style={{ position: 'relative' }}>
                <img src={u} alt="" style={{ width: 90, height: 90, objectFit: 'cover', borderRadius: 8 }} />
                <button type="button" aria-label="Remove photo" onClick={() => setUrls(urls.filter((_, j) => j !== i))}
                  style={{ position: 'absolute', top: 2, right: 2, borderRadius: '50%', border: 0, cursor: 'pointer' }}>×</button>
              </div>
            ))}
          </div>
        )}
        {CLOUD && PRESET ? (
          <input type="file" accept="image/*" multiple disabled={uploading || urls.length >= MAX_IMAGES} onChange={onFiles} />
        ) : (
          <small className="muted">Photo upload isn't configured; paste image URLs below.</small>
        )}
        {uploading && <small className="muted"> Uploading…</small>}
        <label>Or paste image URLs (one per line)<textarea rows="2" value={f.images} onChange={set('images')} /></label>
      </div>

      <fieldset>
        <legend>Fulfilment</legend>
        <label className="check"><input type="checkbox" checked={f.delivery_available} onChange={set('delivery_available')} /> Offer delivery</label>
        {f.delivery_available && <label>Delivery fee ($)<input type="number" step="0.01" min="0" value={f.delivery_fee} onChange={set('delivery_fee')} /></label>}
        <label className="check"><input type="checkbox" checked={f.pickup_available} onChange={set('pickup_available')} /> Offer pickup</label>
        {f.pickup_available && <label>Pickup address (blank = store address)<input value={f.pickup_address} onChange={set('pickup_address')} /></label>}
      </fieldset>

      <label className="check"><input type="checkbox" checked={f.is_active} onChange={set('is_active')} /> Visible in the store</label>
      <button className="btn" disabled={busy || uploading}>{busy ? 'Saving…' : 'Save product'}</button>
    </form>
  );
}
