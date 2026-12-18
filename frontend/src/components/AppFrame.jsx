import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import SiteHeader from './SiteHeader';

export default function AppFrame() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); }, [pathname]);
  const auth = /\/(signin|signup|login)$/.test(pathname) || ['/forgot-password', '/reset-password'].includes(pathname);
  const workspace = !auth && (pathname.startsWith('/admin') || pathname.startsWith('/instructor'));
  return <div className={`app-shell${workspace ? ' workspace-ui' : ''}`}>
    {!auth && <><a className="skip-link" href="#page-content">Skip to content</a><SiteHeader/></>}
    <div id="page-content" tabIndex={-1}><Outlet/></div>
  </div>;
}
