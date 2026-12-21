import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router';
import { getChats, startChat } from '../../api/api.js';
import { getSocket } from '../../api/socket.js';
import { timeAgo } from '../../utils/timeAgo.js';
import { Avatar } from '../ui/Avatar/Avatar.jsx';
import { Button } from '../ui/Button/Button.jsx';
import { Input } from '../ui/Input/Input.jsx';
import { Spinner } from '../ui/Spinner/Spinner.jsx';
import './Chat.css';

// The inbox: a "new chat" box, then my chats, the most recently active first.
// It stays up to date by itself: the server sends "conversation:updated"
// whenever a chat gets a new message or is read.
export function ChatList({ myId }) {
  const [chats, setChats] = useState(null); // null = loading
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState('');
  const [username, setUsername] = useState('');
  const [startError, setStartError] = useState('');
  const [isStarting, setIsStarting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const data = await getChats(page);
        if (ignore) return;
        // Skip any chat we already have (it may have moved up while loading).
        setChats((prev) => [...(prev ?? []), ...data.chats.filter((c) => !prev?.some((p) => p.id === c.id))]);
        setHasMore(data.hasMore);
      } catch (err) {
        if (!ignore) setError(err.message);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [page]);

  // Live: put the updated chat at the top (or add it if it's new).
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    function handleUpdated(chat) {
      setChats((prev) => [chat, ...(prev ?? []).filter((c) => c.id !== chat.id)]);
    }
    socket.on('conversation:updated', handleUpdated);
    return () => socket.off('conversation:updated', handleUpdated);
  }, []);

  async function handleStart(event) {
    event.preventDefault();
    setStartError('');
    setIsStarting(true);
    try {
      const chat = await startChat(username.trim());
      setUsername('');
      navigate(`/chat/${chat.id}`);
    } catch (err) {
      setStartError(err.message);
    } finally {
      setIsStarting(false);
    }
  }

  // NavLink highlights the chat that is open.
  function linkClass({ isActive }) {
    return isActive ? 'chat-list-item chat-list-item-active' : 'chat-list-item';
  }

  return (
    <div className="chat-list">
      <form className="chat-list-new" onSubmit={handleStart}>
        <Input
          label="New chat"
          placeholder="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />
        <Button type="submit" size="sm" loading={isStarting} disabled={!username.trim()}>
          Start
        </Button>
        {startError && (
          <p className="chat-error" role="alert">
            {startError}
          </p>
        )}
      </form>

      {error && (
        <p className="chat-error" role="alert">
          Couldn't load your chats: {error}
        </p>
      )}
      {!chats && !error && <Spinner />}
      {chats?.length === 0 && <p className="chat-note">No chats yet. Start one above, or press Message on someone's profile.</p>}

      <nav aria-label="Chats">
        {chats?.map((chat) => (
          <NavLink key={chat.id} to={`/chat/${chat.id}`} className={linkClass}>
            <Avatar src={chat.otherUser.avatarUrl} name={chat.otherUser.username} size={36} />
            <span className="chat-list-text">
              <span className="chat-list-top">
                <span className="chat-list-name">u/{chat.otherUser.username}</span>
                {chat.lastMessage && <span className="chat-note">{timeAgo(chat.lastMessage.createdAt)}</span>}
              </span>
              <span className="chat-list-preview">
                {chat.lastMessage
                  ? `${chat.lastMessage.sender === myId ? 'You: ' : ''}${chat.lastMessage.body}`
                  : 'No messages yet'}
              </span>
            </span>
            {chat.unreadCount > 0 && (
              <span className="chat-badge" aria-label={`${chat.unreadCount} unread`}>
                {chat.unreadCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {hasMore && (
        <Button variant="secondary" size="sm" onClick={() => setPage(page + 1)}>
          Load more
        </Button>
      )}
    </div>
  );
}
