import { Spinner } from '../Spinner/Spinner.jsx';
import './Button.css';

// Reddit-style pill button.
// variant: 'primary' (orange) | 'secondary' (grey) | 'ghost' (transparent) | 'danger' (red)
// size: 'sm' | 'md'. loading: shows a spinner and blocks clicks.
// Any other prop (onClick, aria-label...) is passed to the real <button>.
export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  disabled = false,
  type = 'button',
  children,
  ...rest
}) {
  const classes = ['button', `button-${variant}`, `button-${size}`];
  if (fullWidth) classes.push('button-full');

  return (
    <button type={type} className={classes.join(' ')} disabled={disabled || loading} {...rest}>
      {loading ? <Spinner size="sm" /> : children}
    </button>
  );
}
