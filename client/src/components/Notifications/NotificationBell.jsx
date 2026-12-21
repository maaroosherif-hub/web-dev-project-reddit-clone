import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationRead,
  markAllNotificationsRead,
} from '../../api/api.js';
import { getSocket } from '../../api/socket.js';
import { useAuth } from '../../context/authContext.js';
import { timeAgo } from '../../utils/timeAgo.js';
import { Avatar } from '../ui/Avatar/Avatar.jsx';
import { Spinner } from '../ui/Spinner/Spinner.jsx';
import './NotificationBell.css';

// The sentence for one notification. The server only sends the type and the names.
function describe(n) {
  const who = n.actor ? `u/${n.actor.username}` : 'Someone';
  const title = n.post ? `"${n.post.title}"` : 'your post';
  switch (n.type) {
    case 'comment_on_post':
      return `${who} commented on your post ${title}`;
    case 'reply_to_comment':
      return `${who} replied to your comment on ${title}`;
    case 'post_upvoted':
      return n.count > 1 ? `Your post ${title} got ${n.count} upvotes` : `${who} upvoted your post ${title}`;
    case 'post_removed':
      return `A moderator removed your post ${title} from r/${n.community?.name}`;
    case 'banned':
      return `You were banned from r/${n.community?.name}`;
    default:
      return 'New notification';
  }
}

// Where a click takes you: the post, or the community for a ban.
function linkOf(n) {
  if (n.post && n.community) return `/r/${n.community.name}/comments/${n.post.id}`;
  if (n.community) return `/r/${n.community.name}`;
  return '/';
}

// The bell in the navbar: a live unread badge, and a list that opens on click.
// Only shown when logged in.
export function NotificationBell() {
  const { user } = useAuth();
  const [unread, setUnread] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [list, setList] = useState(null); // null = not loaded yet
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const boxRef = useRef(null);
  const navigate = useNavigate();

  // The badge: ask once, then the server pushes each new notification.
  useEffect(() => {
    if (!user) return;
    const socket = getSocket();
    getUnreadNotificationCount()
      .then((data) => setUnread(data.count))
      .catch(() => {}); // not critical: the next push or reload fixes it

    function handleNew(notification) {
      // A grouped upvote can come again with the same id: move it to the top instead of adding it twice.
      setList((prev) => prev && [notification, ...prev.filter((n) => n.id !== notification.id)]);
      getUnreadNotificationCount()
        .then((data) => setUnread(data.count))
        .catch(() => {});
    }
    socket?.on('notification:new', handleNew);
    return () => socket?.off('notification:new', handleNew);
  }, [user]);

  // Load the list when it's opened (and "Load more").
  useEffect(() => {
    if (!isOpen) return;
    let ignore = false;
    getNotifications(page)
      .then((data) => {
        if (ignore) return;
        setList((prev) => (page === 1 ? data.notifications : [...(prev ?? []), ...data.notifications]));
        setHasMore(data.hasMore);
        setError('');
      })
      .catch((err) => !ignore && setError(err.message));
    return () => {
      ignore = true;
    };
  }, [isOpen, page]);

  // A click outside the box closes it (like ui/Dropdown).
  useEffect(() => {
    if (!isOpen) return;
    function handleClickOutside(event) {
      if (!boxRef.current.contains(event.target)) setIsOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  function toggle() {
    if (!isOpen) setPage(1); // reopening = fresh list from page 1
    setIsOpen(!isOpen);
  }

  function handleClick(n) {
    setIsOpen(false);
    if (!n.readAt) {
      setUnread((count) => Math.max(count - 1, 0));
      setList((prev) => prev.map((x) => (x.id === n.id ? { ...x, readAt: new Date().toISOString() } : x)));
      markNotificationRead(n.id).catch(() => {});
    }
    navigate(linkOf(n));
  }

  async function handleReadAll() {
    try {
      await markAllNotificationsRead();
      setUnread(0);
      setList((prev) => prev?.map((n) => (n.readAt ? n : { ...n, readAt: new Date().toISOString() })));
    } catch (err) {
      setError(err.message);
    }
  }

  if (!user) return null;

  return (
    <div className="notification-bell" ref={boxRef}>
      <button
        type="button"
        className="notification-bell-button"
        onClick={toggle}
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={isOpen}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z" strokeLinejoin="round" />
          <path d="M10 20a2 2 0 0 0 4 0" />
        </svg>
        {unread > 0 && <span className="notification-bell-badge">{unread > 99 ? '99+' : unread}</span>}
      </button>

      {isOpen && (
        <div className="notification-bell-panel" role="dialog" aria-label="Notifications">
          <div className="notification-bell-header">
            <strong>Notifications</strong>
            {unread > 0 && (
              <button type="button" className="notification-bell-link" onClick={handleReadAll}>
                Mark all as read
              </button>
            )}
          </div>

          {error && (
            <p className="notification-bell-note notification-bell-error" role="alert">
              Couldn't load notifications: {error}
            </p>
          )}
          {!list && !error && <Spinner />}
          {list?.length === 0 && <p className="notification-bell-note">No notifications yet.</p>}

          <ul className="notification-bell-list">
            {list?.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  className={n.readAt ? 'notification-bell-item' : 'notification-bell-item notification-bell-unread'}
                  onClick={() => handleClick(n)}
                >
                  <Avatar src={n.actor?.avatarUrl} name={n.actor?.username ?? '?'} size={32} />
                  <span className="notification-bell-text">
                    {describe(n)}
                    <span className="notification-bell-time">{timeAgo(n.updatedAt)}</span>
                  </span>
                  {!n.readAt && <span className="notification-bell-dot" aria-label="Unread" />}
                </button>
              </li>
            ))}
          </ul>

          {hasMore && (
            <button type="button" className="notification-bell-link notification-bell-more" onClick={() => setPage(page + 1)}>
              Load more
            </button>
          )}
        </div>
      )}
    </div>
  );
}
