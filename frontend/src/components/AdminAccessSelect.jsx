import { useId } from 'react';
import { ADMIN_ACCESS_LEVELS, normalizeAdminPermission } from '../utils/adminPermissions';
export default function AdminAccessSelect({ value, onChange }) {
  const id = useId();
  const permission = normalizeAdminPermission(value);
  return <div><label htmlFor={id} className="form-label small fw-semibold">Administrator access</label><select id={id} className="form-select" value={permission} aria-describedby={`${id}-help`} onChange={event => onChange(event.target.value)}>{ADMIN_ACCESS_LEVELS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select><p id={`${id}-help`} className="small text-muted mt-2 mb-0">{ADMIN_ACCESS_LEVELS.find(option => option.value === permission).description}</p></div>;
}
