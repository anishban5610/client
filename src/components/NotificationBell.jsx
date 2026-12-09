import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { when } from './common.jsx';

const PING_MS = 25000;
// WebSockets can't go through Vercel's proxy, so they connect to the API host directly (VITE_WS_URL).
const wsUrl = () => `${(import.meta.env.VITE_WS_URL || window.location.origin).replace(/^http/, 'ws')}/api/ws`;

/** Bell with unread badge and dropdown. New notifications arrive instantly over a WebSocket. */
export default function NotificationBell() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const toastRef = useRef(toast);
  toastRef.current = toast;

  const load = useCallback(async () => {
    try {
      const r = await api.notifications();
      setItems(r.items);
      setUnread(r.unread_count);
    } catch { /* keep the last state */ }
  }, []);

  useEffect(() => {
    if (!user) { setItems([]); setUnread(0); return undefined; }
    let ws; let pingTimer; let retryTimer; let attempt = 0; let stopped = false;

    const retry = () => {
      if (!stopped) retryTimer = setTimeout(connect, Math.min(30000, 1000 * 2 ** attempt++)); // backoff, max 30s
    };
    const connect = async () => {
      let ticket;
      try { ({ ticket } = await api.wsTicket()); } catch { retry(); return; } // single-use, expires in 30 s
      if (stopped) return;
      ws = new WebSocket(wsUrl());
      ws.onopen = () => {
        attempt = 0;
        ws.send(JSON.stringify({ ticket }));
        load(); // catch up on anything missed while disconnected
        pingTimer = setInterval(() => ws.readyState === WebSocket.OPEN && ws.send('ping'), PING_MS);
      };
      ws.onmessage = (ev) => {
        let msg;
        try { msg = JSON.parse(ev.data); } catch { return; } // "pong"
        if (msg.type !== 'notification') return;
        const n = msg.notification;
        setItems((list) => (list.some((x) => x.id === n.id) ? list : [n, ...list].slice(0, 30)));
        setUnread((c) => c + 1);
        toastRef.current.info(n.message);
      };
      ws.onclose = () => {
        clearInterval(pingTimer);
        retry();
      };
    };
    connect();
    return () => { stopped = true; clearInterval(pingTimer); clearTimeout(retryTimer); ws?.close(); };
  }, [user, load]);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  if (!user) return null;

  const openItem = async (n) => {
    setOpen(false);
    if (!n.read) {
      setItems((l) => l.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      setUnread((c) => Math.max(0, c - 1));
      api.readNotification(n.id).catch(() => {});
    }
    if (n.order_id) navigate(user.role === 'admin' ? `/seller/orders/${n.order_id}` : '/orders');
  };
  const readAll = async () => {
    setItems((l) => l.map((x) => ({ ...x, read: true })));
    setUnread(0);
    try { await api.readAllNotifications(); toast.success('All notifications marked as read'); } catch (e) { toast.error(e.message); load(); }
  };

  return (
    <div className="bell" ref={box}>
      <button className="btn btn-ghost bell-btn" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        🔔{unread > 0 && <span className="pill bell-pill">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="bell-panel card">
          <div className="row between">
            <strong>Notifications</strong>
            {unread > 0 && <button className="link" onClick={readAll}>Mark all read</button>}
          </div>
          {!items.length && <p className="muted">Nothing yet. Order updates will show up here.</p>}
          {items.map((n) => (
            <button key={n.id} className={`bell-item ${n.read ? '' : 'unread'}`} onClick={() => openItem(n)}>
              <span>{n.message}</span>
              <small className="muted">{when(n.created_at)}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
