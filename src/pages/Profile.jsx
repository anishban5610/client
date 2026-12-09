import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Alert, PasswordRules, passwordProblems } from '../components/common.jsx';

export default function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const seller = user.role === 'admin';
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '', city: user.city || '' });
  const [pw, setPw] = useState({ current_password: '', new_password: '' });
  const [msg, setMsg] = useState({ kind: 'success', text: '' });
  const [pwMsg, setPwMsg] = useState({ kind: 'success', text: '' });

  const save = async (e) => {
    e.preventDefault();
    const body = { name: form.name, phone: form.phone };
    if (!seller) body.city = form.city;
    try {
      setUser((await api.updateMe(body)).user);
      setMsg({ kind: 'success', text: 'Profile saved.' });
      toast.success('Profile saved ✓');
    } catch (err) {
      setMsg({ kind: 'error', text: err.message });
    }
  };

  const changePw = async (e) => {
    e.preventDefault();
    if (passwordProblems(pw.new_password).some(([ok]) => !ok)) return toast.error('Password does not meet all the rules yet');
    try {
      await api.changePassword(pw);
      setPw({ current_password: '', new_password: '' });
      setPwMsg({ kind: 'success', text: 'Password updated.' });
      toast.success('Password updated ✓');
    } catch (err) {
      setPwMsg({ kind: 'error', text: err.message });
    }
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="narrow">
      <form className="card form" onSubmit={save}>
        <h1>My profile</h1>
        <p className="muted">@{user.username || user.name}{user.email ? ` · ${user.email}` : ''} · {user.role} account</p>
        <Alert kind={msg.kind}>{msg.text}</Alert>
        <label>Name<input required value={form.name} onChange={set('name')} /></label>
        <div className="row">
          <label>Phone<input value={form.phone} onChange={set('phone')} /></label>
          {!seller && <label>City<input value={form.city} onChange={set('city')} /></label>}
        </div>
        <button className="btn">Save</button>
      </form>

      <form className="card form" onSubmit={changePw}>
        <h3>Change password</h3>
        <Alert kind={pwMsg.kind}>{pwMsg.text}</Alert>
        <label>Current password<input type="password" required value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} /></label>
        <label>New password<input type="password" required minLength={8} autoComplete="new-password" value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} />
          <PasswordRules value={pw.new_password} /></label>
        <button className="btn">Update password</button>
      </form>
    </div>
  );
}
