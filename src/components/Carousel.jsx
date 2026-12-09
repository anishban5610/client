import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Img, money } from './common.jsx';

const INTERVAL_MS = 4500;
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Auto-rotating showcase of products. Pauses on hover/focus; dots and arrows to navigate. */
export default function Carousel({ products }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = products.length;

  useEffect(() => {
    if (n < 2 || paused || reduced()) return undefined;
    const t = setInterval(() => setI((x) => (x + 1) % n), INTERVAL_MS);
    return () => clearInterval(t);
  }, [n, paused, i]);

  if (!n) return null;
  const go = (d) => setI((x) => (x + d + n) % n);

  return (
    <div className="carousel" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)} aria-roledescription="carousel" aria-label="New arrivals">
      {products.map((p, k) => (
        <Link key={p.id} to={`/product/${p.id}`} className={`slide${k === i ? ' active' : ''}`} aria-hidden={k !== i} tabIndex={k === i ? 0 : -1}>
          <Img src={p.images?.[0]} alt={p.title} />
          <div className="slide-caption"><span>{p.title}</span><strong>{money(p.price)}</strong></div>
        </Link>
      ))}
      {n > 1 && (
        <>
          <button type="button" className="car-btn prev" onClick={() => go(-1)} aria-label="Previous">‹</button>
          <button type="button" className="car-btn next" onClick={() => go(1)} aria-label="Next">›</button>
          <div className="car-dots">
            {products.map((p, k) => <button key={p.id} type="button" className={k === i ? 'active' : ''} onClick={() => setI(k)} aria-label={`Show ${p.title}`} />)}
          </div>
        </>
      )}
    </div>
  );
}
