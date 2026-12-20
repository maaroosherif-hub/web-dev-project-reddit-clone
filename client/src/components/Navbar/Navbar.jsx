
import { Link, useNavigate } from 'react-router';
import { Button } from '../ui/Button/Button.jsx';
import './Navbar.css';
import { useState, useEffect } from 'react';
import { getSearchSuggestions } from '../../api/api.js';

// Top bar on every page: ☰ (phones only), logo, search, Create button.
// Login / avatar menu come from Team 2 later.
// onMenuClick: called when ☰ is pressed (App opens the sidebar drawer).
export function Navbar({ onMenuClick }) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const navigate = useNavigate();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  useEffect(() => {
    const trimmed = query.trim();

    setSuggestions([]);
    setSearchError('');

    if (trimmed.length < 2) {
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();

    setIsLoading(true);

    const timer = setTimeout(async () => {
      try {
        const data = await getSearchSuggestions(
          trimmed,
          controller.signal
        );

        if (!controller.signal.aborted) {
          setSuggestions(data.communities);
        }

      } catch (error) {
        if (!controller.signal.aborted) {
          setSearchError(error.message);
        }

      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };

  }, [query]);

  function handleSearch(event) {
    event.preventDefault(); // a form would normally reload the page (Lab 3)
    const trimmed = query.trim();
    if (!trimmed) return;
    setIsSearchOpen(false);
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

      <form
        className="navbar-search"
        onSubmit={handleSearch}
        role="search"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setIsSearchOpen(false);
          }
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            setIsSearchOpen(false);
          }
        }}
      >
        <input
          className="navbar-search-input"
          type="search"
          placeholder="Search Reddit"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setIsSearchOpen(true);
          }}
          onFocus={() => setIsSearchOpen(true)}
          aria-label="Search"
        />

        {isSearchOpen && suggestions.length > 0 && (
          <div className="search-suggestions">
            {suggestions.map((community) => (
              <Link
                key={community.id}
                to={`/r/${community.name}`}
                className="search-suggestion-item"
                onClick={() => setIsSearchOpen(false)}
              >
                <span>r/{community.name}</span>
                <span>
                  {community.memberCount} {community.memberCount === 1 ? 'member' : 'members'}
                </span>
              </Link>
            ))}
          </div>
        )}
      </form>

      <Button variant="ghost" onClick={() => navigate('/submit')} aria-label="Create post">
        + <span className="navbar-create-text">Create</span>
      </Button>
    </header>
  );
}
