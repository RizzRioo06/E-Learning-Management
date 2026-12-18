import { useId, useState } from 'react';
import apiClient from '../api/apiClient';
import Dialog from './Dialog';
import CloseButton from './CloseButton';

export default function ModuleModal({ courseId, module, onClose, onSuccess }) {
  const prefix = useId();
  const [form, setForm] = useState({ courseId, title: module?.title || '', description: module?.description || '', moduleOrder: module?.moduleOrder || 0 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const close = () => { if (!saving) onClose(); };
  async function submit(event) {
    event.preventDefault();
    setSaving(true); setError('');
    try {
      const payload = { ...form, title: form.title.trim(), description: form.description.trim() };
      const response = module ? await apiClient.put(`/course-modules/${module.moduleId}`, payload) : await apiClient.post('/course-modules', payload);
      onSuccess(response.data.data?.moduleId || response.data.moduleId || module?.moduleId);
    } catch (err) { setError(err.response?.data?.message || 'The module couldn’t be saved. Please try again.'); }
    finally { setSaving(false); }
  }
  return <Dialog label={module ? 'Edit module' : 'Create module'} onClose={close} className="workspace-ui">
    <form onSubmit={submit}><div className="modal-header"><h2 className="modal-title">{module ? 'Edit module' : 'Create module'}</h2><CloseButton onClick={close} disabled={saving}/></div>
      <div className="modal-body">{error && <p className="alert alert-danger" role="alert">{error}</p>}
        <div className="form-group mb-4"><label htmlFor={`${prefix}-title`}>Module title</label><input id={`${prefix}-title`} className="form-control" value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} maxLength={255} disabled={saving} required/></div>
        <div className="form-group"><label htmlFor={`${prefix}-description`}>Description</label><textarea id={`${prefix}-description`} className="form-control" value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} rows={4} disabled={saving}/></div>
      </div>
      <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={close} disabled={saving}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : module ? 'Save changes' : 'Create module'}</button></div>
    </form>
  </Dialog>;
}
