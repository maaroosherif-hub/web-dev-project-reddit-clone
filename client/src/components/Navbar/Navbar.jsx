import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import './Navbar.css';

// The bar at the top of every page: menu button (phones/tablets), logo,
// search bar and the login button.
//
// Props:
//   onMenuClick → called when the ☰ button is pressed. O3 uses it to open
//                 the left sidebar as a drawer on small screens.
//
// Coming later:
//   O4 → show the user's avatar + menu instead of "Log In" when logged in
//   O5 → "Log In" opens the login modal
//   O10 → live dropdown of results while typing in the search bar
export function Navbar({ onMenuClick }) {
  // What the user has typed in the search box. React "controls" the input:
  // the input always shows this value, and typing updates it.
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  function handleSearch(event) {
    // A <form> normally reloads the page on submit. We stop that and
    // change the URL ourselves, so the app stays a single-page app.
    event.preventDefault();

    const trimmed = query.trim();
    if (!trimmed) return;

    // encodeURIComponent turns spaces and symbols into URL-safe text,
    // e.g. "react & vite" → "react%20%26%20vite".
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <header className="navbar">
      <button
        type="button"
        className="navbar-menu-button"
        onClick={onMenuClick}
        aria-label="Open menu"
      >
        <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
          <path d="M2 4h16M2 10h16M2 16h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>

      <Link to="/" className="navbar-logo" aria-label="Home">
        <span className="navbar-logo-icon" aria-hidden="true">r/</span>
        <span className="navbar-logo-text">reddit clone</span>
      </Link>

      <form className="navbar-search" onSubmit={handleSearch} role="search">
        <svg className="navbar-search-icon" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
          <circle cx="8.5" cy="8.5" r="6" stroke="currentColor" strokeWidth="2" fill="none" />
          <path d="M13 13l5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input
          className="navbar-search-input"
          type="search"
          placeholder="Search Reddit"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Search"
        />
      </form>

      <div className="navbar-actions">
        {/* O5 will make this open the login modal. */}
        <button type="button" className="navbar-login-button">
          Log In
        </button>
      </div>
    </header>
  );
}
