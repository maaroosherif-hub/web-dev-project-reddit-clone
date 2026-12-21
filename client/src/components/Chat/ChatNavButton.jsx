import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getUnreadChatCount } from '../../api/api.js';
import { getSocket } from '../../api/socket.js';
import { useAuth } from '../../context/authContext.js';
import './Chat.css';

// The chat icon in the navbar, with the number of unread messages.
// Only shown when logged in.
export function ChatNavButton() {
  const { user } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user) return;
    const socket = getSocket();

    async function refresh() {
      try {
        setUnread((await getUnreadChatCount()).count);
      } catch {
        // Keep the old number; the next event tries again.
      }
    }

    refresh();
    // Any new message or read chat can change the number, so ask again.
    socket?.on('message:new', refresh);
    socket?.on('conversation:updated', refresh);
    return () => {
      socket?.off('message:new', refresh);
      socket?.off('conversation:updated', refresh);
    };
  }, [user]);

  if (!user) return null;

  return (
    <Link to="/chat" className="chat-nav-button" aria-label={unread ? `Chat, ${unread} unread` : 'Chat'}>
      {/* A speech bubble */}
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" strokeLinejoin="round" />
      </svg>
      {unread > 0 && <span className="chat-badge">{unread > 99 ? '99+' : unread}</span>}
    </Link>
  );
}
