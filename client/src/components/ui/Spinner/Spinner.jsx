import './Spinner.css';

// A spinning circle shown while something loads. size: 'sm' | 'md'
export function Spinner({ size = 'md' }) {
  return <span className={`spinner spinner-${size}`} role="status" aria-label="Loading" />;
}
