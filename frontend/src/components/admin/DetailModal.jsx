import Modal from './Modal';
export default function DetailModal({ show, onClose, title, loading, children }) {
  return <Modal show={show} onClose={onClose} title={title} size="lg">
    <div className="modal-body" aria-busy={loading}>
      {loading ? <div className="loading-container" role="status"><div className="spinner-border text-primary"/><p className="mt-2">Loading details…</p></div> : children}
    </div>
    <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={onClose}>Close</button></div>
  </Modal>;
}
