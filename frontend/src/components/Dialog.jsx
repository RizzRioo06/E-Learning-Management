import { createPortal } from 'react-dom';
import useDialog from '../hooks/useDialog';

export default function Dialog({ open = true, onClose, label, labelledBy, children, className = '' }) {
  const ref = useDialog(open, onClose);
  if (!open) return null;
  return createPortal(<div className={`app-dialog-backdrop ${className}`} onClick={event => { if (event.target === event.currentTarget) onClose?.(); }}><section ref={ref} className="app-dialog" role="dialog" aria-modal="true" aria-label={labelledBy ? undefined : label || 'Dialog'} aria-labelledby={labelledBy} tabIndex={-1}>{children}</section></div>, document.body);
}
