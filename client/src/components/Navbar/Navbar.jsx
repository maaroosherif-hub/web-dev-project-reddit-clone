import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../../context/authContext.js';
import { Button } from '../ui/Button/Button.jsx';
import { Avatar } from '../ui/Avatar/Avatar.jsx';
import { Dropdown } from '../ui/Dropdown/Dropdown.jsx';
import './Navbar.css';

// Top bar on every page: ☰ (phones only), logo, search, Create button,
// then Log In (logged out) or your avatar menu (logged in).
// onMenuClick: called when ☰ is pressed (App opens the sidebar drawer).
export function Navbar({ onMenuClick }) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { user, openAuthModal, logout } = useAuth();

  function handleLogout() {
    logout();
    navigate('/'); // don't stay on a page that showed your own data
  }

  function handleSearch(event) {
    event.preventDefault(); // a form would normally reload the page (Lab 3)
    const trimmed = query.trim();
    if (!trimmed) return;
    // encodeURIComponent makes text URL-safe: "a & b" → "a%20%26%20b"
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <header className="navbar">
      <button type="button" className="navbar-menu" onClick={onMenuClick} aria-label="Open menu">
        ☰
      </button>

      <Link to="/" className="navbar-logo">
        <span className="navbar-logo-icon" aria-hidden="true">
          r/
        </span>
        <span className="navbar-logo-text">reddit clone</span>
      </Link>

      <form className="navbar-search" onSubmit={handleSearch} role="search">
        <input
          className="navbar-search-input"
          type="search"
          placeholder="Search Reddit"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Search"
        />
      </form>

      <Button variant="ghost" onClick={() => navigate('/submit')} aria-label="Create post">
        + <span className="navbar-create-text">Create</span>
      </Button>

      {user ? (
        <Dropdown
          label="Account menu"
          trigger={<Avatar src={user.avatarUrl} name={user.username} size={32} />}
          items={[
            { label: 'View profile', onClick: () => navigate(`/u/${user.username}`) },
            { label: 'Settings', onClick: () => navigate('/settings') },
            { label: 'Log out', onClick: handleLogout },
          ]}
        />
      ) : (
        <Button onClick={() => openAuthModal('login')}>Log In</Button>
      )}
    </header>
  );
}
