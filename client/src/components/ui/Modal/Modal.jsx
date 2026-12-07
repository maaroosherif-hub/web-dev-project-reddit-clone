import { useEffect } from 'react';
import './Modal.css';

// A popup box over a dark background.
// Closes on: the × button, a click on the dark background, the Escape key.
// The page controls it: <Modal isOpen={...} onClose={...} title="...">content</Modal>
export function Modal({ isOpen, onClose, title, children }) {
  // While open, listen for Esc on the whole page. The returned function is
  // the cleanup: it stops listening when the modal closes.
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Closed → draw nothing.
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      {/* stopPropagation: a click inside the box must not reach the backdrop */}
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="modal-title">{title}</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}
