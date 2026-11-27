import { useEffect } from 'react';
import { NavLink } from 'react-router';
import './LeftSidebar.css';

// The menu on the left side of every page.
//
// Tablet/desktop (768px+): always visible next to the page.
// Phone (under 768px): hidden off-screen, slides in as a "drawer" when the
// ☰ button in the Navbar is pressed.
//
// Props:
//   isOpen      → true when the drawer is open (only matters on phones)
//   onClose     → called to close the drawer (link clicked, backdrop, Esc)
//   communities → list of joined communities: [{ id, name, iconUrl }]
//                 (empty for now; O8 will pass the real list)
//
// Coming later:
//   O6 → "Create a community" opens the create-community modal
export function LeftSidebar({ isOpen, onClose, communities = [] }) {
  // Close the drawer when the Escape key is pressed.
  // useEffect runs AFTER React draws the component. We add a keyboard
  // listener, and the function we return removes it again ("cleanup"),
  // so we never end up with duplicate listeners.
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // NavLink is like Link, but it tells us if its URL is the current page,
  // so we can highlight it.
  function linkClass({ isActive }) {
    return isActive ? 'left-sidebar-link left-sidebar-link-active' : 'left-sidebar-link';
  }

  return (
    <>
      {/* Dark layer behind the drawer on phones. Clicking it closes the drawer. */}
      {isOpen && (
        <div className="left-sidebar-backdrop" onClick={onClose} aria-hidden="true" />
      )}

      <aside className={isOpen ? 'left-sidebar left-sidebar-open' : 'left-sidebar'}>
        <nav className="left-sidebar-section">
          {/* "end" means: only active on exactly "/", not on every page. */}
          <NavLink to="/" end className={linkClass} onClick={onClose}>
            <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
              <path d="M3 9l7-6 7 6v8h-5v-5H8v5H3z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            </svg>
            Home
          </NavLink>
          <NavLink to="/submit" className={linkClass} onClick={onClose}>
            <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
              <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            Create Post
          </NavLink>
        </nav>

        <div className="left-sidebar-section">
          <h2 className="left-sidebar-heading">Communities</h2>

          {/* O6 will make this open the create-community modal. */}
          <button type="button" className="left-sidebar-link left-sidebar-button">
            <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
              <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M10 7v6M7 10h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            Create a community
          </button>

          {communities.length === 0 ? (
            <p className="left-sidebar-empty">Communities you join will show up here.</p>
          ) : (
            // .map() turns each community object into a link.
            // "key" helps React tell the items apart when the list changes.
            communities.map((community) => (
              <NavLink
                key={community.id}
                to={`/r/${community.name}`}
                className={linkClass}
                onClick={onClose}
              >
                {community.iconUrl ? (
                  <img className="left-sidebar-icon" src={community.iconUrl} alt="" />
                ) : (
                  <span className="left-sidebar-icon left-sidebar-icon-placeholder" aria-hidden="true">
                    r/
                  </span>
                )}
                r/{community.name}
              </NavLink>
            ))
          )}
        </div>
      </aside>
    </>
  );
}
