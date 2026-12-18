export default function DetailSection({ label, children, className = '' }) {
  return (
    <div className={`detail-section ${className}`}>
      <h3 className="detail-label">{label.replace(/^\d+\.\s*/, "")}</h3>
      {children}
    </div>
  )
}

