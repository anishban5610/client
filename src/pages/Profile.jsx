import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Alert } from '../components/common.jsx';

export default function Profile() {
  const { user, setUser } = useAuth();
  const seller = user.role === 'seller';
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '', city: user.city || '', shop_name: user.shop_name || '', shop_description: user.shop_description || '' });
  const [pw, setPw] = useState({ current_password: '', new_password: '' });
  const [msg, setMsg] = useState({ kind: 'success', text: '' });
  const [pwMsg, setPwMsg] = useState({ kind: 'success', text: '' });

  const save = async (e) => {
    e.preventDefault();
    const body = { name: form.name, phone: form.phone, city: form.city };
    if (seller) Object.assign(body, { shop_name: form.shop_name, shop_description: form.shop_description });
    try {
      setUser((await api.updateMe(body)).user);
      setMsg({ kind: 'success', text: 'Profile saved.' });
    } catch (err) {
      setMsg({ kind: 'error', text: err.message });
    }
  };

  const changePw = async (e) => {
    e.preventDefault();
    try {
      await api.changePassword(pw);
      setPw({ current_password: '', new_password: '' });
      setPwMsg({ kind: 'success', text: 'Password updated.' });
    } catch (err) {
      setPwMsg({ kind: 'error', text: err.message });
    }
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="narrow">
      <form className="card form" onSubmit={save}>
        <h1>My profile</h1>
        <p className="muted">{user.email} · {user.role} account</p>
        <Alert kind={msg.kind}>{msg.text}</Alert>
        <label>Name<input required value={form.name} onChange={set('name')} /></label>
        <div className="row">
          <label>Phone<input value={form.phone} onChange={set('phone')} /></label>
          <label>City<input value={form.city} onChange={set('city')} /></label>
        </div>
        {seller && (
          <>
            <label>Shop name<input required minLength={2} value={form.shop_name} onChange={set('shop_name')} /></label>
            <label>Shop description<textarea rows="2" value={form.shop_description} onChange={set('shop_description')} /></label>
          </>
        )}
        <button className="btn">Save</button>
      </form>

      <form className="card form" onSubmit={changePw}>
        <h3>Change password</h3>
        <Alert kind={pwMsg.kind}>{pwMsg.text}</Alert>
        <label>Current password<input type="password" required value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} /></label>
        <label>New password<input type="password" required minLength={8} value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} /></label>
        <button className="btn">Update password</button>
      </form>
    </div>
  );
}
