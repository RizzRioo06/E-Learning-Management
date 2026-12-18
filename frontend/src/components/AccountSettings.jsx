import CloseButton from './CloseButton';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import apiClient from '../api/apiClient';
import { studentAPI, instructorAPI } from '../services/api';
import { clearSession, readSession } from '../utils/session';
import Dialog from './Dialog';
import Icon from './Icon';

export default function AccountSettings({ role = 'STUDENT' }) {
  const session = readSession();
  const user = session.user;
  const valid = Boolean(user && session.role === role);
  const instructor = role === 'INSTRUCTOR';
  const signIn = instructor ? '/instructor/signin' : '/student/signin';
  const navigate = useNavigate();
  const [form, setForm] = useState(() => ({ firstName: user?.firstName || '', lastName: user?.lastName || '', email: user?.email || '', ...(instructor ? { bio: user?.bio || '', expertise: user?.expertise || '' } : {}) }));
  const [dialog, setDialog] = useState(null);
  const [confirmation, setConfirmation] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { if (!valid) navigate(signIn, { replace: true }); }, [valid, signIn, navigate]);
  if (!valid) return null;
  const changed = Object.entries(form).some(([key, value]) => value !== (user[key] || ''));
  const id = user.studentId || user.instructorId || user.id;
  const update = event => setForm(previous => ({ ...previous, [event.target.name]: event.target.value }));
  const close = () => { if (!pending) { setDialog(null); setError(''); setConfirmation(''); } };

  async function confirmAction(event) {
    event.preventDefault();
    if (dialog === 'delete' && confirmation !== 'DELETE') return;
    setPending(true);
    setError('');
    try {
      if (!id) throw new Error('Your account could not be identified. Please sign in again.');
      if (dialog === 'delete') {
        await (instructor ? instructorAPI.deleteInstructor(id) : studentAPI.deleteStudent(id));
        clearSession();
        navigate('/', { replace: true, state: { message: 'Your account has been deleted.' } });
      } else {
        await apiClient.put(`/${instructor ? 'instructors' : 'students'}/${id}`, form);
        clearSession();
        navigate(signIn, { replace: true, state: { message: 'Profile updated. Please sign in again to continue.' } });
      }
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'We couldn’t save your changes. Please try again.');
    } finally { setPending(false); }
  }

  return <main className="settings-page container py-5" style={{ maxWidth: 960 }}>
    <div className="page-heading mb-4"><div><p className="eyebrow">Your account</p><h1>Settings</h1><p className="text-muted mb-0">Keep your details up to date.</p></div><Link to={instructor ? '/instructor/dashboard' : '/my-courses'} className="btn btn-outline-secondary"><Icon name="back" size={16}/>Back to {instructor ? 'workspace' : 'learning'}</Link></div>
    <section className="card mb-4" aria-labelledby="profile-title"><div className="card-body">
      <h2 className="h5" id="profile-title">Profile details</h2><p className="text-muted small mb-4">Changes to your profile require you to sign in again.</p>
      <form onSubmit={event => { event.preventDefault(); setDialog('save'); }}>
        <div className="row g-3">
          <div className="col-sm-6"><label className="form-label small fw-semibold" htmlFor="firstName">First name</label><input className="form-control" id="firstName" name="firstName" autoComplete="given-name" required value={form.firstName} onChange={update}/></div>
          <div className="col-sm-6"><label className="form-label small fw-semibold" htmlFor="lastName">Last name</label><input className="form-control" id="lastName" name="lastName" autoComplete="family-name" required value={form.lastName} onChange={update}/></div>
          <div className="col-12"><label className="form-label small fw-semibold" htmlFor="email">Email address</label><input className="form-control" id="email" name="email" type="email" autoComplete="email" required value={form.email} onChange={update}/></div>
          {instructor && <><div className="col-12"><label className="form-label small fw-semibold" htmlFor="bio">About you</label><textarea className="form-control" id="bio" name="bio" rows={4} value={form.bio} onChange={update}/></div><div className="col-12"><label className="form-label small fw-semibold" htmlFor="expertise">Expertise</label><input className="form-control" id="expertise" name="expertise" value={form.expertise} onChange={update}/></div></>}
        </div><button type="submit" className="btn btn-primary mt-4" disabled={!changed || pending}>Save changes</button>
      </form>
    </div></section>
    <section className="card mb-4" aria-labelledby="password-title"><div className="card-body"><h2 className="h5" id="password-title">Password</h2><p className="text-muted small">Request a link to change your password.</p><Link className="btn btn-outline-secondary" to={`/forgot-password?role=${role}`}><Icon name="lock" size={16}/>Change password</Link></div></section>
    <section className="card" aria-labelledby="delete-title"><div className="card-body"><h2 className="h5 text-danger" id="delete-title">Delete account</h2><p className="text-muted small">Permanently delete your account. This action cannot be undone.</p><button className="btn btn-outline-danger" onClick={() => { setDialog('delete'); setError(''); }}>Delete my account</button></div></section>
    <Dialog open={Boolean(dialog)} onClose={close} label={dialog === 'delete' ? 'Delete your account' : 'Confirm profile changes'}>
      <form onSubmit={confirmAction}>
        <div className="modal-header"><h2 className="modal-title">{dialog === 'delete' ? 'Delete your account?' : 'Save these changes?'}</h2><CloseButton onClick={close} disabled={pending} aria-label="Close dialog"/></div>
        <div className="modal-body">{dialog === 'delete' ? <><p>Your account will be permanently deleted. You won’t be able to undo this action.</p><label className="form-label" htmlFor="delete-confirm">Type <strong>DELETE</strong> to confirm</label><input id="delete-confirm" className="form-control" autoComplete="off" value={confirmation} onChange={event => setConfirmation(event.target.value)} required/></> : <p className="mb-0">Your profile will be updated, then you’ll sign in again to continue.</p>}{error && <p className="alert alert-danger mt-3 mb-0" role="alert">{error}</p>}</div>
        <div className="modal-footer"><button type="button" className="btn btn-secondary" disabled={pending} onClick={close}>Cancel</button><button type="submit" className={`btn ${dialog === 'delete' ? 'btn-danger' : 'btn-primary'}`} disabled={pending || (dialog === 'delete' && confirmation !== 'DELETE')}>{pending ? 'Please wait…' : dialog === 'delete' ? 'Delete account' : 'Save and sign in'}</button></div>
      </form>
    </Dialog>
  </main>;
}
