import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import apiClient from '../api/apiClient';
import { useAuth } from '../state/AuthContext';
import Brand from './Brand';
import Icon from './Icon';
import PasswordInput from './PasswordInput';
import { signInErrorMessage } from '../api/authErrors';
import { clearSession } from '../utils/session';
import '../pages/styles/Auth.css';

export default function AuthForm({ userType = 'student', title, subtitle, redirectPath, signUpPath }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, logout } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const admin = userType === 'admin';

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = admin ? '/admins/auth/login' : `/auth/${userType}/login`;
      const { data } = await apiClient.post(endpoint, { email: email.trim(), password });
      const user = data[userType];
      if (!data.token || !user) {
        setError('LearnHub returned an incomplete sign-in response. Please try again.');
        return;
      }
      if (admin) { clearSession(); login(user, data.token); }
      else {
        logout();
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(user));
        localStorage.setItem('userRole', userType.toUpperCase());
      }
      navigate(redirectPath || '/', { replace: true });
    } catch (err) {
      setError(signInErrorMessage(err));
    } finally { setLoading(false); }
  }

  return <main className="auth-page">
    <div className="auth-container">
      <div className="auth-header"><Brand/><p className="eyebrow">{admin ? 'Administration' : userType === 'instructor' ? 'Instructor workspace' : 'Your learning space'}</p><h1 className="auth-title">{title || 'Welcome back.'}</h1><p className="auth-subtitle">{subtitle || 'Sign in to pick up where you left off.'}</p></div>
      {location.state?.message && <p className="success-message" role="status">{location.state.message}</p>}
      {error && <p className="error-message" role="alert" id="signin-error">{error}</p>}
      <form onSubmit={handleSubmit} className="auth-form" aria-describedby={error ? 'signin-error' : undefined}>
        <div className="form-group"><label htmlFor="email">Email address</label><input id="email" type="email" name="email" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} placeholder={`${userType}@example.com`} required/></div>
        <div className="form-group"><label htmlFor="password">Password</label><PasswordInput id="password" name="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} placeholder="Enter your password" required/></div>
        {!admin && <div className="form-footer"><Link to={`/forgot-password?role=${userType.toUpperCase()}`}>Forgot password?</Link></div>}
        <button type="submit" className="btn-submit" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}{!loading && <Icon name="arrow" size={17}/>}</button>
      </form>
      {signUpPath && <p className="auth-switch">New here? <Link to={signUpPath}>Create an account</Link></p>}
      <div className="auth-role-links" aria-label="Other sign in options">{userType !== 'student' && <Link to="/student/signin">Student</Link>}{userType !== 'instructor' && <Link to="/instructor/signin">Instructor</Link>}{!admin && <Link to="/admin/login">Admin</Link>}</div>
      <Link className="auth-back" to="/"><Icon name="back" size={15}/>Back to courses</Link>
    </div>
  </main>;
}
