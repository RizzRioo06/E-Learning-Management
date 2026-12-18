import { useState } from 'react';
import Icon from './Icon';
import '../styles/sidebar.css';

export default function WorkspaceSidebar({ title, items, active, onSelect, collapsed, onCollapse }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  return <aside className={`workspace-sidebar ${collapsed ? 'is-collapsed' : ''} ${mobileOpen ? 'is-mobile-open' : ''}`}>
    <div className="workspace-sidebar-header"><span>{title}</span><button type="button" className="sidebar-desktop-toggle" aria-expanded={!collapsed} aria-label={collapsed ? 'Expand workspace navigation' : 'Collapse workspace navigation'} onClick={() => onCollapse(!collapsed)}><Icon name={collapsed ? 'menu' : 'close'} size={18}/></button><button type="button" className="sidebar-mobile-toggle" aria-expanded={mobileOpen} aria-label={mobileOpen ? 'Close workspace navigation' : 'Open workspace navigation'} onClick={() => setMobileOpen(!mobileOpen)}><Icon name={mobileOpen ? 'close' : 'menu'} size={18}/></button></div>
    <nav aria-label={title}>{items.map(item => <button type="button" key={item.id} className={active === item.id ? 'active' : ''} title={collapsed ? item.label : undefined} aria-label={item.label} aria-current={active === item.id ? 'page' : undefined} onClick={() => { onSelect(item.id); setMobileOpen(false); }}><Icon name={item.icon}/><span>{item.label}</span></button>)}</nav>
  </aside>;
}
