import { useId } from 'react';
import './Input.css';

// Multi-line text field. Same look and props as Input, plus rows.
export function TextArea({ label, error, value = '', maxLength, rows = 6, ...rest }) {
  const id = useId();

  return (
    <div className="input">
      {label && (
        <label className="input-label" htmlFor={id}>
          {label}
        </label>
      )}
      <textarea
        id={id}
        className={error ? 'input-field input-field-error' : 'input-field'}
        value={value}
        maxLength={maxLength}
        rows={rows}
        {...rest}
      />
      <div className="input-footer">
        {error && <span className="input-error">{error}</span>}
        {maxLength && (
          <span className="input-counter">
            {value.length}/{maxLength}
          </span>
        )}
      </div>
    </div>
  );
}
