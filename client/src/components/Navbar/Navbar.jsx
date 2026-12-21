import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../../context/authContext.js';
import { Button } from '../ui/Button/Button.jsx';
import { Avatar } from '../ui/Avatar/Avatar.jsx';
import { Dropdown } from '../ui/Dropdown/Dropdown.jsx';
import { getSearchSuggestions } from '../../api/api.js';
import { ChatNavButton } from '../Chat/ChatNavButton.jsx';
import { NotificationBell } from '../Notifications/NotificationBell.jsx';
import { Icon } from '../ui/Icon/Icon.jsx';
import { ThemeToggle } from './ThemeToggle.jsx';
import './Navbar.css';

export function Navbar({ onMenuClick }) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState({
    communities: [],
    users: []
  });
  const [isLoading, setIsLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const navigate = useNavigate();
  const { user, openAuthModal, logout } = useAuth();

  useEffect(() => {
    const trimmed = query.trim();

    setSuggestions({
      communities: [],
      users: []
    });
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
          setSuggestions({
            communities: data.communities,
            users: data.users
          });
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

  function handleLogout() {
    logout();
    navigate('/');
  }

  function handleSearch(event) {
    event.preventDefault();

    const trimmed = query.trim();

    if (!trimmed) return;

    setIsSearchOpen(false);

    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <header className="navbar">

      <button
        type="button"
        className="navbar-menu"
        onClick={onMenuClick}
        aria-label="Open menu"
      >
        <Icon name="menu" />
      </button>

      <Link to="/" className="navbar-logo">
        <span className="navbar-logo-icon" aria-hidden="true">
          r/
        </span>

        <span className="navbar-logo-text">
          reddit clone
        </span>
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
        <span className="navbar-search-icon">
          <Icon name="search" size={18} />
        </span>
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

        {isSearchOpen &&
          (suggestions.communities.length > 0 ||
            suggestions.users.length > 0) && (
            <div className="search-suggestions">

              {suggestions.communities.map((community) => (
                <Link
                  key={community.id}
                  to={`/r/${community.name}`}
                  className="search-suggestion-item"
                  onClick={() => setIsSearchOpen(false)}
                >
                  <span>r/{community.name}</span>

                  <span>
                    {community.memberCount}{' '}
                    {community.memberCount === 1
                      ? 'member'
                      : 'members'}
                  </span>

                </Link>
              ))}
              {suggestions.users.map((user) => (
                <Link
                  key={user.id}
                  to={`/u/${user.username}`}
                  className="search-suggestion-item"
                  onClick={() => setIsSearchOpen(false)}
                >
                  <span>u/{user.username}</span>

                  <span>{user.displayName}</span>
                </Link>
              ))}

            </div>
          )}

      </form>

      <Button
        variant="ghost"
        onClick={() => navigate('/submit')}
        aria-label="Create post"
      >
        <Icon name="plus" />
        <span className="navbar-create-text">Create</span>
      </Button>

      <ThemeToggle />
      <ChatNavButton />
      <NotificationBell />

      {user ? (
        <Dropdown
          label="Account menu"
          trigger={
            <Avatar
              src={user.avatarUrl}
              name={user.username}
              size={32}
            />
          }
          items={[
            {
              label: 'View profile',
              onClick: () => navigate(`/u/${user.username}`)
            },
            {
              label: 'Settings',
              onClick: () => navigate('/settings')
            },
            {
              label: 'Log out',
              onClick: handleLogout
            },
          ]}
        />
      ) : (
        <>
          {/* Hidden on phones (Navbar.css): Log In is enough there, and it links to Sign Up. */}
          <span className="navbar-signup">
            <Button variant="secondary" onClick={() => openAuthModal('signup')}>
              Sign Up
            </Button>
          </span>
          <Button onClick={() => openAuthModal('login')}>
            Log In
          </Button>
        </>
      )}

    </header>
  );
}