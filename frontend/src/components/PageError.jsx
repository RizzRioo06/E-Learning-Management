import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom';
import Brand from './Brand';
export default function PageError() {
  const error = useRouteError();
  const missing = isRouteErrorResponse(error) && error.status === 404;
  return <main className="container py-5" style={{ maxWidth: 640 }}><Brand/><div className="card mt-5"><div className="card-body"><p className="eyebrow">{missing ? 'Page not found' : 'Let’s try that again'}</p><h1>{missing ? 'This page isn’t here.' : 'This page couldn’t load.'}</h1><p className="text-muted">{missing ? 'The link may have changed. You can find your next course in the library.' : 'Check your connection, then reload the page to continue.'}</p><div className="d-flex flex-wrap gap-2"><Link to="/" className="btn btn-primary">Back to courses</Link>{!missing && <button type="button" className="btn btn-outline-secondary" onClick={() => window.location.reload()}>Reload page</button>}</div></div></div></main>;
}
