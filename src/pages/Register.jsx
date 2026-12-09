import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Alert } from '../components/common.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ role: 'buyer', name: '', email: '', password: '', phone: '', city: '', shop_name: '', shop_description: '', admin_pin: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const seller = form.role === 'admin';

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body = { ...form };
      if (!seller) { delete body.shop_name; delete body.shop_description; delete body.admin_pin; }
      const user = await register(body);
      navigate(user.role === 'admin' ? '/seller/products/new' : '/', { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form className="card form narrow" onSubmit={submit}>
      <h1>Create account</h1>
      <div className="seg">
        <button type="button" className={!seller ? 'active' : ''} onClick={() => setForm({ ...form, role: 'buyer' })}>🛍 Customer</button>
        <button type="button" className={seller ? 'active' : ''} onClick={() => setForm({ ...form, role: 'admin' })}>🔑 Admin</button>
      </div>
      <Alert>{error}</Alert>
      <label>Full name<input required value={form.name} onChange={set('name')} /></label>
      <label>Email<input type="email" required autoComplete="email" value={form.email} onChange={set('email')} /></label>
      <label>Password<input type="password" required minLength={8} autoComplete="new-password" value={form.password} onChange={set('password')} />
        <small className="muted">At least 8 characters with a letter and a digit.</small></label>
      <div className="row">
        <label>Phone<input type="tel" value={form.phone} onChange={set('phone')} /></label>
        <label>City<input value={form.city} onChange={set('city')} /></label>
      </div>
      {seller && (
        <>
          <label>Admin PIN<input type="password" required autoComplete="off" value={form.admin_pin} onChange={set('admin_pin')} /></label>
          <label>Store name<input required minLength={2} value={form.shop_name} onChange={set('shop_name')} /></label>
          <label>Store description<textarea rows="2" value={form.shop_description} onChange={set('shop_description')} /></label>
        </>
      )}
      <button className="btn btn-block" disabled={busy}>{busy ? 'Creating…' : 'Sign up'}</button>
      <p className="muted">Already registered? <Link to="/login">Log in</Link></p>
    </form>
  );
}
