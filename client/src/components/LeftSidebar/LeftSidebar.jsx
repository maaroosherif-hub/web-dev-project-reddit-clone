import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router';
import { getMyCommunities } from '../../api/api.js';
import { useAuth } from '../../context/authContext.js';
import { CreateCommunityModal } from '../CreateCommunityModal/CreateCommunityModal.jsx';
import { Avatar } from '../ui/Avatar/Avatar.jsx';
import { Icon } from '../ui/Icon/Icon.jsx';
import './LeftSidebar.css';

// The menu on the left.
// Tablet/desktop: always visible. Phone: a drawer that slides in when isOpen.
// isOpen / onClose come from App (the drawer state lives there).
// communitiesVersion changes when the joined list is out of date.
export function LeftSidebar({ isOpen, onClose, communitiesVersion, onCommunityCreated }) {
  // The communities the user joined: [{ id, name, iconUrl }], from the server.
  const [communities, setCommunities] = useState([]);
  const [error, setError] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const navigate = useNavigate();
  const { user, openAuthModal } = useAuth(); // user is null for a guest

  // Load the joined communities when the sidebar first appears, and again
  // every time communitiesVersion changes (create, join, leave).
  // A guest joined nothing, so there is nothing to ask the server.
  useEffect(() => {
    if (!user) return;
    async function load() {
      try {
        setCommunities(await getMyCommunities());
        setError('');
      } catch (err) {
        setError(err.message); // e.g. server off → show a message, don't crash
      }
    }
    load();
  }, [communitiesVersion, user]);

  function handleCreated(community) {
    setIsCreateOpen(false);
    onCommunityCreated();
    navigate(`/r/${community.name}`);
  }

  // Esc closes the drawer (cleanup removes the listener, like the Modal).
  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // NavLink tells us if its link is the current page, so we can highlight it.
  function linkClass({ isActive }) {
    return isActive ? 'left-sidebar-link left-sidebar-link-active' : 'left-sidebar-link';
  }

  return (
    <>
      {/* Dark area behind the drawer on phones. Clicking it closes the drawer. */}
      {isOpen && <div className="left-sidebar-backdrop" onClick={onClose} aria-hidden="true" />}

      <aside className={isOpen ? 'left-sidebar left-sidebar-open' : 'left-sidebar'}>
        <nav className="left-sidebar-section">
          {/* "end": only highlighted on exactly "/", not on every page */}
          {/* Create Post lives in the navbar (+ Create), like on Reddit. */}
          <NavLink to="/" end className={linkClass} onClick={onClose}>
            <Icon name="home" />
            Home
          </NavLink>
          <NavLink to="/saved" className={linkClass} onClick={onClose}>
            <Icon name="bookmark" />
            Saved
          </NavLink>
          <NavLink to="/drafts" className={linkClass} onClick={onClose}>
            <Icon name="draft" />
            Drafts
          </NavLink>
        </nav>

        <div className="left-sidebar-section">
          <h2 className="left-sidebar-heading">Communities</h2>
          <button
            type="button"
            className="left-sidebar-link left-sidebar-button"
            onClick={() => {
              onClose(); // on phones the drawer would cover the form
              if (user) setIsCreateOpen(true);
              else openAuthModal('login');
            }}
          >
            <Icon name="plus" />
            Start a community
          </button>
          {!user ? (
            <p className="left-sidebar-empty">Log in to see the communities you joined.</p>
          ) : error ? (
            <p className="left-sidebar-empty">Couldn't load communities: {error}</p>
          ) : communities.length === 0 ? (
            <p className="left-sidebar-empty">Communities you join show up here.</p>
          ) : (
            communities.map((community) => (
              <NavLink
                key={community.id}
                to={`/r/${community.name}`}
                className={linkClass}
                onClick={onClose}
              >
                <Avatar src={community.iconUrl} name={community.name} size={24} />
                r/{community.name}
              </NavLink>
            ))
          )}
        </div>
      </aside>

      {/* Outside the aside: its slide animation would trap the modal inside the drawer. */}
      {isCreateOpen && <CreateCommunityModal onClose={() => setIsCreateOpen(false)} onCreated={handleCreated} />}
    </>
  );
}
