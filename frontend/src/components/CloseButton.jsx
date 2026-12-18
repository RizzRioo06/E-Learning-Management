import Icon from './Icon';
import '../styles/overlays.css';

export default function CloseButton({ onClick, disabled, className = '', ...props }) {
  return <button {...props} type="button" className={`dialog-close-button ${className}`} onClick={onClick} disabled={disabled} aria-label={props['aria-label'] || 'Close dialog'}><Icon name="close" size={17}/><span>Close</span></button>;
}
