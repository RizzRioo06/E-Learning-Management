/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import Icon from '../components/Icon';
const ToastContext = createContext(null);
const palette = { success: { tone: 'var(--accent)', icon: 'check' }, info: { tone: 'var(--accent)', icon: 'book' }, warning: { tone: 'var(--warning)', icon: 'alert' }, error: { tone: 'var(--danger)', icon: 'alert' } };

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const remove = useCallback(id => setToasts(previous => previous.filter(toast => toast.id !== id)), []);
  const add = useCallback((message, options = {}) => {
    const id = Date.now() + Math.random();
    const { duration = 4000, type = 'success', title = null } = options;
    setToasts(previous => [...previous, { id, message, type, title }]);
    if (duration > 0) setTimeout(() => remove(id), duration);
    return id;
  }, [remove]);
  const value = useMemo(() => ({ add, remove }), [add, remove]);
  return <ToastContext.Provider value={value}>{children}<div className="toast-stack" role="status" aria-live="polite" aria-atomic="false">{toasts.map(toast => {
    const colors = palette[toast.type] || palette.info;
    return <div key={toast.id} className="app-toast" style={{ borderLeftColor: colors.tone }}><span style={{ color: colors.tone }}><Icon name={colors.icon}/></span><div className="app-toast-message">{toast.title && <strong>{toast.title}</strong>}<span>{toast.message}</span></div><button type="button" onClick={() => remove(toast.id)} aria-label="Dismiss notification"><Icon name="close" size={15}/></button></div>;
  })}</div></ToastContext.Provider>;
}
export function useToast() { const context = useContext(ToastContext); if (!context) throw new Error('useToast must be used within ToastProvider'); return context; }
