import CloseButton from '../CloseButton';
import { useId } from 'react';
import Dialog from '../Dialog';

export default function Modal({ show, onClose, title, children, size = '' }) {
  const titleId = useId();
  return <Dialog open={show} onClose={onClose} label="Manage record" labelledBy={title ? titleId : undefined} className={`workspace-ui dialog-${size}`}>
    <div className="modal-content">
      {title && <div className="modal-header"><h2 className="modal-title" id={titleId}>{title}</h2><CloseButton onClick={onClose} aria-label="Close dialog"/></div>}
      {children}
    </div>
  </Dialog>;
}
