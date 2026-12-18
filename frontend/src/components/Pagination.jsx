import { useId } from 'react';
import Icon from './Icon';
import { pageNumbers } from '../utils/pagination';
import '../styles/lists.css';

export default function Pagination({ pagination: state, label = 'records', sizes = [5, 10, 25, 50] }) {
  const id = useId();
  const options = [...new Set([...sizes, state.pageSize])].sort((a, b) => a - b);
  if (!state.total) return null;
  return <div className="pagination-footer">
    <p className="pagination-summary" role="status">{state.start}–{state.end} of {state.total} {label}</p>
    <label className="page-size" htmlFor={id}>Per page<select id={id} value={state.pageSize} onChange={event => state.setPageSize(event.target.value)}>{options.map(size => <option key={size} value={size}>{size}</option>)}</select></label>
    <nav className="page-navigation" aria-label={`${label} pagination`}>
      <button type="button" aria-label={`Previous ${label} page`} disabled={state.page <= 1} onClick={() => state.setPage(state.page - 1)}><Icon name="back" size={16}/></button>
      {pageNumbers(state.page, state.pageCount).map(value => typeof value === 'number' ? <button type="button" key={value} aria-label={`${label} page ${value}`} aria-current={value === state.page ? 'page' : undefined} onClick={() => state.setPage(value)}>{value}</button> : <span key={value} aria-hidden="true">…</span>)}
      <button type="button" aria-label={`Next ${label} page`} disabled={state.page >= state.pageCount} onClick={() => state.setPage(state.page + 1)}><Icon name="arrow" size={16}/></button>
    </nav>
  </div>;
}
