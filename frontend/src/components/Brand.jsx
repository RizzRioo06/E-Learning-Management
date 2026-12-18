import { Link } from 'react-router-dom';
import Icon from './Icon';

export default function Brand({ suffix }) {
  return <Link className="app-brand" to="/" aria-label="LearnHub home"><span className="app-brand-mark"><Icon name="book" size={21}/></span><span>LearnHub{suffix && <small>{suffix}</small>}</span></Link>;
}
