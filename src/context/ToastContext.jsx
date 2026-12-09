import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

const ToastContext = createContext(null);
const ICON = { success: '✓', error: '✕', info: '🔔' };

/** Lightweight toasts: `const toast = useToast(); toast.success('Saved')`. */
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id) => setItems((list) => list.filter((t) => t.id !== id)), []);
  const show = useCallback((kind, text, ms = 3000) => {
    const id = nextId.current++;
    setItems((list) => [...list.slice(-3), { id, kind, text }]);
    setTimeout(() => dismiss(id), ms);
  }, [dismiss]);

  const api = useMemo(() => ({
    success: (t, ms) => show('success', t, ms),
    error: (t, ms) => show('error', t, ms ?? 5000),
    info: (t, ms) => show('info', t, ms ?? 5000),
  }), [show]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toasts" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast toast-${t.kind}`} role={t.kind === 'error' ? 'alert' : 'status'} onClick={() => dismiss(t.id)}>
            <span className="toast-icon" aria-hidden="true">{ICON[t.kind]}</span>
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
