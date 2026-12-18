import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import Brand from './Brand';
import Icon from './Icon';
import { clearSession, readSession } from '../utils/session';
import { useAuth } from '../state/AuthContext';
import '../styles/navigation.css';

export default function SiteHeader() {
  const session = readSession();
  const { admin: adminUser, logout } = useAuth();
  const user = session.user || adminUser;
  const role = session.role || (adminUser ? 'ADMIN' : null);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();
  const instructor = role === 'INSTRUCTOR';
  const admin = role === 'ADMIN';

  useEffect(() => {
    const dismiss = event => {
      if (event.key === 'Escape') {
        if (ref.current?.contains(document.activeElement)) ref.current.querySelector('button')?.focus();
        setOpen(false);
      } else if (event.type === 'pointerdown' && !ref.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', dismiss);
    return () => { document.removeEventListener('pointerdown', dismiss); document.removeEventListener('keydown', dismiss); };
  }, []);

  return <header className="site-header">
    <div className="site-header-inner">
      <Brand />
      <nav className="site-links" aria-label="Main navigation">
        <NavLink to="/" end>Explore</NavLink>
        {user && role === 'STUDENT' && <><NavLink to="/my-courses">My learning</NavLink><NavLink to="/accomplishments">Achievements</NavLink></>}
        {user && (instructor || admin) && <NavLink to={admin ? '/admin' : '/instructor/dashboard'}>Workspace</NavLink>}
      </nav>
      <div className="site-account" ref={ref}>
        <button type="button" className={user ? 'account-trigger' : 'btn btn-primary'} aria-expanded={open} aria-controls="site-account-links" onClick={() => setOpen(!open)}>
          {user ? <><span className="account-avatar">{user.firstName?.[0] || 'U'}</span><span className="account-name">{user.firstName || 'Account'}</span></> : 'Sign in'}<Icon name="chevron" size={15}/>
        </button>
        {open && <nav className="account-popover" id="site-account-links" aria-label={user ? 'Account' : 'Sign in options'} onClick={() => setOpen(false)}>
          {user ? <>
            <div className="account-summary"><strong>{user.firstName} {user.lastName}</strong><small>{user.email}</small></div>
            {role === 'STUDENT' && <><NavLink to="/my-courses"><Icon name="book"/>My learning</NavLink><NavLink to="/accomplishments"><Icon name="award"/>Achievements</NavLink></>}
            {instructor && <NavLink to="/instructor/dashboard"><Icon name="grid"/>Workspace</NavLink>}
            {admin ? <NavLink to="/admin"><Icon name="shield"/>Admin workspace</NavLink> : <NavLink to={instructor ? '/instructor/settings' : '/student/settings'}><Icon name="settings"/>Settings</NavLink>}
            <button type="button" onClick={() => { clearSession(); logout(); navigate(admin ? '/admin/login' : instructor ? '/instructor/signin' : '/student/signin'); }}><Icon name="logout"/>Sign out</button>
          </> : <>
            <NavLink to="/student/signin"><Icon name="book"/>Student sign in</NavLink>
            <NavLink to="/instructor/signin"><Icon name="users"/>Instructor sign in</NavLink>
            <NavLink to="/admin/login"><Icon name="shield"/>Admin sign in</NavLink>
          </>}
        </nav>}
      </div>
    </div>
  </header>;
}
