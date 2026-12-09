import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { Alert, Fulfillment, Img, money } from '../components/common.jsx';

export default function Cart() {
  const { cart, setQty, remove } = useCart();
  const navigate = useNavigate();
  const toast = useToast();
  const [error, setError] = useState('');

  const run = (fn, done) => fn().then(() => { setError(''); if (done) toast.success(done); }).catch((e) => { setError(e.message); toast.error(e.message); });

  if (!cart.groups.length) {
    return <div className="center"><h1>Your cart is empty</h1><Link to="/" className="btn">Start shopping</Link></div>;
  }

  return (
    <div>
      <h1>Your cart</h1>
      <Alert>{error}</Alert>
      {cart.has_unavailable && <Alert>Some items are unavailable or exceed stock. Adjust them to continue.</Alert>}
      {cart.groups.map((g) => (
        <section key={g.seller_id} className="card group">
          <div className="row between">
            <h3>{g.seller_name}</h3>
            <Fulfillment delivery={g.delivery_available} pickup={g.pickup_available} />
          </div>
          {g.items.map(({ product: p, quantity, line_total, available }) => (
            <div key={p.id} className="line">
              <Img src={p.images?.[0]} alt="" className="thumb" />
              <div className="grow">
                <Link to={`/product/${p.id}`}>{p.title}</Link>
                <div className="muted">{money(p.price)} each</div>
                {!available && <div className="bad">Only {p.stock} available</div>}
              </div>
              <input type="number" className="qty" min="1" max={p.stock} value={quantity}
                onChange={(e) => run(() => setQty(p.id, Math.max(1, Number(e.target.value) || 1)))} />
              <strong className="line-total">{money(line_total)}</strong>
              <button className="link bad" onClick={() => run(() => remove(p.id), `Removed from cart: ${p.title}`)}>Remove</button>
            </div>
          ))}
          <div className="row end"><span className="muted">Subtotal</span> <strong>{money(g.subtotal)}</strong></div>
        </section>
      ))}
      <div className="card summary row between">
        <div><div className="muted">Items subtotal (delivery fees added at checkout)</div><strong className="big">{money(cart.subtotal)}</strong></div>
        <button className="btn" disabled={cart.has_unavailable} onClick={() => navigate('/checkout')}>Proceed to checkout</button>
      </div>
    </div>
  );
}
