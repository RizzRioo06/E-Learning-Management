import { forwardRef, useId, useState } from 'react';
import Icon from './Icon';
import './PasswordInput.css';

const PasswordInput = forwardRef(function PasswordInput({ id, className = '', visibilityLabel = 'password', ...props }, ref) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const [visible, setVisible] = useState(false);

  return <div className="password-input">
    <input {...props} ref={ref} id={inputId} className={`password-field ${className}`} type={visible ? 'text' : 'password'}/>
    <button type="button" className="password-toggle" aria-label={`${visible ? 'Hide' : 'Show'} ${visibilityLabel}`} aria-pressed={visible} aria-controls={inputId} disabled={props.disabled} onClick={() => setVisible(current => !current)}>
      <Icon name={visible ? 'eye-off' : 'eye'} size={20}/>
    </button>
  </div>;
});

export default PasswordInput;
