import { useEffect, useState } from 'react';

export const money = (n) => `$${Number(n || 0).toFixed(2)}`;
export const when = (iso) => (iso ? new Date(iso).toLocaleString() : '');

export const PLACEHOLDER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='450'%3E%3Crect width='100%25' height='100%25' fill='%23e2e8f0'/%3E%3Ctext x='50%25' y='50%25' fill='%2394a3b8' font-family='sans-serif' font-size='28' text-anchor='middle'%3ENo image%3C/text%3E%3C/svg%3E";

/** Product image with graceful fallback when the URL is empty or broken. */
export function Img({ src, alt, ...rest }) {
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [src]);
  return <img src={!src || bad ? PLACEHOLDER : src} alt={alt} onError={() => setBad(true)} loading="lazy" {...rest} />;
}

export function Stars({ value = 0, count }) {
  const full = Math.round(value);
  return (
    <span className="stars" title={`${value} / 5`}>
      {'★'.repeat(full)}{'☆'.repeat(5 - full)}
      {count !== undefined && <small className="muted"> ({count})</small>}
    </span>
  );
}

const STATUS_LABEL = {
  placed: 'Placed', confirmed: 'Confirmed', shipped: 'Shipped', out_for_delivery: 'Shipped',
  ready_for_pickup: 'Ready for pickup', delivered: 'Delivered', cancelled: 'Cancelled',
};
export const statusLabel = (s) => STATUS_LABEL[s] || s;

/** Tracking number / link for a shipped order. */
export function Tracking({ order }) {
  if (!order.tracking) return null;
  return (
    <div className="tracking">
      📦 {order.tracking_url
        ? <a href={order.tracking_url} target="_blank" rel="noopener noreferrer">Track your package ↗</a>
        : <>Tracking number: <strong>{order.tracking}</strong></>}
      {order.tracking_url && <small className="muted"> ({order.tracking})</small>}
    </div>
  );
}

export function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{statusLabel(status)}</span>;
}

/** Delivery / pickup availability chips. */
export function Fulfillment({ delivery, pickup }) {
  return (
    <span className="chips">
      {delivery && <span className="chip">🚚 Delivery</span>}
      {pickup && <span className="chip">🏬 Pickup</span>}
    </span>
  );
}

export function Alert({ kind = 'error', children }) {
  return children ? <div className={`alert alert-${kind}`} role="alert">{children}</div> : null;
}

export const passwordProblems = (pw) => [
  [pw.length >= 8, 'At least 8 characters'],
  [/[A-Z]/.test(pw), 'An upper-case letter'],
  [/[a-z]/.test(pw), 'A lower-case letter'],
  [/\d/.test(pw), 'A number'],
  [/[^A-Za-z0-9\s]/.test(pw), 'A special character (! @ # $ …)'],
];

/** Live checklist that ticks off each password rule as the user types. */
export function PasswordRules({ value }) {
  return (
    <ul className="pw-rules" aria-live="polite">
      {passwordProblems(value).map(([ok, label]) => (
        <li key={label} className={ok ? 'ok' : ''}>{ok ? '✓' : '○'} {label}</li>
      ))}
    </ul>
  );
}
