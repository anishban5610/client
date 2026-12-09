import { useEffect, useRef } from 'react';

const COLORS = ['#f43f5e', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899'];

/** Full-screen confetti burst with a "Bought!" prompt. Calls `onDone` after `ms`. */
export default function Celebration({ message = 'Bought!', sub = 'Your order has been placed.', ms = 2600, onDone }) {
  const canvas = useRef(null);
  const finish = useRef(onDone);
  finish.current = onDone;

  useEffect(() => {
    const timer = setTimeout(() => finish.current?.(), ms);
    const cvs = canvas.current;
    if (!cvs || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => clearTimeout(timer);
    const ctx = cvs.getContext('2d');
    const resize = () => { cvs.width = window.innerWidth; cvs.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);
    const pieces = Array.from({ length: 160 }, () => ({
      x: cvs.width / 2, y: cvs.height / 2.4,
      vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 15 - 4,
      size: 6 + Math.random() * 6, rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.4,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    }));
    let frame;
    const tick = () => {
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      for (const p of pieces) {
        p.vy += 0.38; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      }
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => { clearTimeout(timer); cancelAnimationFrame(frame); window.removeEventListener('resize', resize); };
  }, [ms]);

  return (
    <div className="celebrate" role="status">
      <canvas ref={canvas} className="celebrate-canvas" aria-hidden="true" />
      <div className="celebrate-card">
        <div className="celebrate-check" aria-hidden="true">✓</div>
        <h1>{message}</h1>
        <p className="muted">{sub}</p>
      </div>
    </div>
  );
}
