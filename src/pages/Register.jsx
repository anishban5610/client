import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Alert, PasswordRules, passwordProblems } from '../components/common.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ role: 'buyer', name: '', username: '', email: '', password: '', phone: '', city: '', admin_pin: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const seller = form.role === 'admin';

  const submit = async (e) => {
    e.preventDefault();
    if (passwordProblems(form.password).some(([ok]) => !ok)) return toast.error('Password does not meet all the rules yet');
    setBusy(true);
    try {
      const body = { ...form };
      if (!seller) delete body.admin_pin;
      else delete body.city;
      const user = await register(body);
      toast.success(`Account created. Welcome, ${user.name}!`);
      navigate(user.role === 'admin' ? '/seller/products/new' : '/', { replace: true });
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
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
      <label>Username{seller ? '' : ' (optional)'}<input required={seller} minLength={3} maxLength={30} autoComplete="username" value={form.username} onChange={set('username')} />
        <small className="muted">{seller ? 'Letters, digits, _ or . — starts with a letter.' : "Leave blank and we'll create one from your name."}</small></label>
      <label>Email{seller ? ' (or phone below)' : ''}<input type="email" required={!seller} autoComplete="email" value={form.email} onChange={set('email')} /></label>
      <label>Phone{seller ? ' (or email above)' : ' (optional)'}<input type="tel" required={seller && !form.email} value={form.phone} onChange={set('phone')} /></label>
      <label>Password<input type="password" required minLength={8} autoComplete="new-password" value={form.password} onChange={set('password')} />
        <PasswordRules value={form.password} /></label>
      {!seller && <label>City<input value={form.city} onChange={set('city')} /></label>}
      {seller && <label>Admin PIN<input type="password" required autoComplete="off" value={form.admin_pin} onChange={set('admin_pin')} /></label>}
      <button className="btn btn-block" disabled={busy}>{busy ? 'Creating…' : 'Sign up'}</button>
      <p className="muted">Already registered? <Link to="/login">Log in</Link></p>
    </form>
  );
}
