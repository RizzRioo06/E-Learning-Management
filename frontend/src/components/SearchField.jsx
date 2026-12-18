import { useEffect, useId, useRef, useState } from 'react';
import Icon from './Icon';
import '../styles/lists.css';

export default function SearchField({ value = '', onChange, label = 'Search records', placeholder = 'Search…' }) {
  const id = useId();
  const [draft, setDraft] = useState(value);
  const input = useRef(null);
  useEffect(() => { setDraft(value); }, [value]);
  return <form className="search-field" role="search" aria-label={label} onSubmit={event => { event.preventDefault(); onChange(draft.trim()); }}>
    <label className="visually-hidden" htmlFor={id}>{label}</label>
    <div className="search-input-shell"><Icon name="search" size={18}/><input ref={input} id={id} type="search" value={draft} placeholder={placeholder} onChange={event => { setDraft(event.target.value); if (!event.target.value) onChange(''); }}/>{draft && <button type="button" className="search-clear" aria-label={`Clear ${label.toLowerCase()}`} onClick={() => { setDraft(''); onChange(''); input.current?.focus(); }}><Icon name="close" size={15}/></button>}</div>
    <button type="submit" className="search-submit">Search</button>
  </form>;
}
