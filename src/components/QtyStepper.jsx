import { useState } from 'react';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

/** Quantity the buyer already has of `productId` in the cart (0 if none). */
export function useCartQty(productId) {
  const { cart } = useCart();
  for (const g of cart.groups) {
    const hit = g.items.find((i) => i.product.id === productId);
    if (hit) return hit.quantity;
  }
  return 0;
}

/** [🗑 or −] [qty] [+] control shown instead of "Add to cart" once an item is in the cart. */
export default function QtyStepper({ product: p, quantity, block = false }) {
  const { setQty, remove } = useCart();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const run = async (fn, done) => {
    setBusy(true);
    try {
      await fn();
      if (done) toast.success(done);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  const dec = () => (quantity <= 1
    ? run(() => remove(p.id), `Removed from cart: ${p.title}`)
    : run(() => setQty(p.id, quantity - 1), `Reduced: ${p.title} (${quantity - 1} in cart)`));
  const inc = () => run(() => setQty(p.id, quantity + 1), `Added to cart: ${p.title} (${quantity + 1} in cart)`);

  return (
    <div className={`stepper ${block ? 'stepper-block' : ''}`} role="group" aria-label={`${p.title} quantity in cart`}>
      <button type="button" className="stepper-btn" disabled={busy} onClick={dec}
        aria-label={quantity <= 1 ? 'Remove from cart' : 'Decrease quantity'}>{quantity <= 1 ? '🗑' : '−'}</button>
      <span className="stepper-qty" aria-live="polite">{quantity}</span>
      <button type="button" className="stepper-btn" disabled={busy || quantity >= p.stock} onClick={inc}
        aria-label="Increase quantity" title={quantity >= p.stock ? `Only ${p.stock} in stock` : undefined}>+</button>
    </div>
  );
}
