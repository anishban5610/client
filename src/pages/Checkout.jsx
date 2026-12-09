import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Celebration from '../components/Celebration.jsx';
import { useCart } from '../context/CartContext.jsx';
import { Alert, money } from '../components/common.jsx';

/** Pick delivery/pickup per seller, enter an address if needed, pay cash on delivery. */
export default function Checkout() {
  const { user } = useAuth();
  const { cart, refresh } = useCart();
  const navigate = useNavigate();
  const toast = useToast();
  const [choice, setChoice] = useState({}); // seller_id -> 'delivery' | 'pickup'
  const [addr, setAddr] = useState({ full_name: user.name, phone: user.phone || '', line1: '', line2: '', city: user.city || '', state: '', postal_code: '', ...(user.default_address || {}) });
  const [phone, setPhone] = useState(user.phone || '');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  // default each seller to delivery when possible, else pickup
  useEffect(() => {
    setChoice((prev) => {
      const next = {};
      cart.groups.forEach((g) => { next[g.seller_id] = prev[g.seller_id] || (g.delivery_available ? 'delivery' : 'pickup'); });
      return next;
    });
  }, [cart.groups]);

  if (done) return <Celebration message="Bought!" sub="Your order has been placed. Pay cash on delivery / pickup." onDone={() => navigate('/orders', { state: { placed: true } })} />;
  if (!cart.groups.length) return <div className="center"><h1>Nothing to check out</h1><Link to="/" className="btn">Shop</Link></div>;

  const needsAddress = Object.values(choice).includes('delivery');
  const fee = (g) => (choice[g.seller_id] === 'delivery' ? g.delivery_fee : 0);
  const total = cart.groups.reduce((s, g) => s + g.subtotal + fee(g), 0);
  const impossible = cart.groups.some((g) => !g.delivery_available && !g.pickup_available);
  const set = (k) => (e) => setAddr({ ...addr, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.checkout({
        payment_method: 'cod', fulfillment: choice, notes,
        phone: needsAddress ? addr.phone : phone,
        delivery_address: needsAddress ? addr : undefined,
      });
      setDone(true);
      refresh();
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
      setBusy(false);
      refresh();
    }
  };

  return (
    <form onSubmit={submit}>
      <h1>Checkout</h1>
      <Alert>{error}</Alert>
      {impossible && <Alert>Items from one seller can't all be delivered or picked up together. Split them into separate carts by removing some items.</Alert>}

      <section className="card group">
        <h3>1. How do you want to receive each order?</h3>
        {cart.groups.map((g) => (
          <div key={g.seller_id} className="fulfil">
            <div><strong>{g.seller_name}</strong> <span className="muted">· {g.items.length} item(s) · {money(g.subtotal)}</span></div>
            <div className="seg">
              <button type="button" disabled={!g.delivery_available} className={choice[g.seller_id] === 'delivery' ? 'active' : ''}
                onClick={() => setChoice({ ...choice, [g.seller_id]: 'delivery' })}>🚚 Delivery {g.delivery_available ? `(${g.delivery_fee ? money(g.delivery_fee) : 'free'})` : '(n/a)'}</button>
              <button type="button" disabled={!g.pickup_available} className={choice[g.seller_id] === 'pickup' ? 'active' : ''}
                onClick={() => setChoice({ ...choice, [g.seller_id]: 'pickup' })}>🏬 Pickup {g.pickup_available ? '(free)' : '(n/a)'}</button>
            </div>
            {choice[g.seller_id] === 'pickup' && <small className="muted">Collect from: {g.pickup_address}</small>}
          </div>
        ))}
      </section>

      <section className="card form">
        <h3>2. Contact {needsAddress ? '& delivery address' : 'details'}</h3>
        {needsAddress ? (
          <>
            <div className="row">
              <label>Full name<input required value={addr.full_name} onChange={set('full_name')} /></label>
              <label>Phone<input required minLength={7} value={addr.phone} onChange={set('phone')} /></label>
            </div>
            <label>Address line 1<input required value={addr.line1} onChange={set('line1')} /></label>
            <label>Address line 2<input value={addr.line2} onChange={set('line2')} /></label>
            <div className="row">
              <label>City<input required value={addr.city} onChange={set('city')} /></label>
              <label>State<input value={addr.state} onChange={set('state')} /></label>
              <label>Postal code<input required value={addr.postal_code} onChange={set('postal_code')} /></label>
            </div>
          </>
        ) : (
          <label>Phone (so the seller can reach you)<input required minLength={7} value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
        )}
        <label>Notes for the seller (optional)<textarea rows="2" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
      </section>

      <section className="card">
        <h3>3. Payment</h3>
        <label className="check"><input type="radio" checked readOnly /> 💵 Cash on delivery / at pickup</label>
        <small className="muted">Other payment methods are coming soon. You pay the seller in cash when you receive your order.</small>
      </section>

      <section className="card summary">
        {cart.groups.map((g) => (
          <div key={g.seller_id} className="row between"><span>{g.seller_name} — items {money(g.subtotal)}{fee(g) ? ` + delivery ${money(fee(g))}` : ''}</span><span>{money(g.subtotal + fee(g))}</span></div>
        ))}
        <div className="row between"><strong className="big">Total to pay in cash</strong><strong className="big">{money(total)}</strong></div>
        <button className="btn btn-block" disabled={busy || impossible || cart.has_unavailable}>{busy ? 'Placing order…' : 'Place order (cash on delivery)'}</button>
      </section>
    </form>
  );
}
