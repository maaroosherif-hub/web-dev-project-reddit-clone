import { useEffect, useRef, useState } from 'react';
import './Dropdown.css';

// A button that opens a small menu.
// items: [{ label: 'Edit', onClick: () => {...}, danger: false }]
// label: name for screen readers, e.g. "Post options".
export function Dropdown({ trigger, label, items, align = 'right' }) {
  const [isOpen, setIsOpen] = useState(false);
  // A reference to this dropdown's own box on the page.
  const menuRef = useRef(null);

  // While open: a click anywhere OUTSIDE the box closes the menu.
  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event) {
      if (!menuRef.current.contains(event.target)) setIsOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  return (
    <div className="dropdown" ref={menuRef}>
      <button
        type="button"
        className="dropdown-trigger"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={label}
        aria-expanded={isOpen}
      >
        {trigger}
      </button>

      {isOpen && (
        <ul className={`dropdown-menu dropdown-menu-${align}`}>
          {items.map((item) => (
            <li key={item.label}>
              <button
                type="button"
                className={item.danger ? 'dropdown-item dropdown-item-danger' : 'dropdown-item'}
                onClick={() => {
                  setIsOpen(false);
                  item.onClick();
                }}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
