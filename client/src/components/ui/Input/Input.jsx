import { useId } from 'react';
import './Input.css';

// A text field with a label, an error message and an optional "12/300" counter.
// Controlled: the parent gives value + onChange (the page remembers the text).
export function Input({ label, error, value = '', maxLength, ...rest }) {
  // useId makes a unique id so <label htmlFor> points at this exact input.
  const id = useId();

  return (
    <div className="input">
      {label && (
        <label className="input-label" htmlFor={id}>
          {label}
        </label>
      )}
      <input
        id={id}
        className={error ? 'input-field input-field-error' : 'input-field'}
        value={value}
        maxLength={maxLength}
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
