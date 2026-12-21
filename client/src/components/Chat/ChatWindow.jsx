import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { getChat, getMessages, sendMessage, markChatRead } from '../../api/api.js';
import { getSocket } from '../../api/socket.js';
import { timeAgo } from '../../utils/timeAgo.js';
import { Avatar } from '../ui/Avatar/Avatar.jsx';
import { Button } from '../ui/Button/Button.jsx';
import { Spinner } from '../ui/Spinner/Spinner.jsx';
import './Chat.css';

const TYPING_SHOWN_MS = 3000; // how long "typing…" stays after the last key press
const TYPING_SEND_EVERY_MS = 2000; // don't tell the server more often than this

// One open chat: header, messages (with "Load older"), and the send box.
export function ChatWindow({ chatId, myId }) {
  const [chat, setChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [isOtherTyping, setIsOtherTyping] = useState(false);

  const bottomRef = useRef(null); // an empty div under the last message, to scroll to
  const lastTypingSentRef = useRef(0);

  // Load the chat and its newest messages, then mark them read.
  useEffect(() => {
    let ignore = false;
    async function load() {
      setIsLoading(true);
      setError('');
      try {
        const [chatData, messageData] = await Promise.all([getChat(chatId), getMessages(chatId)]);
        if (ignore) return;
        setChat(chatData);
        setMessages(messageData.messages);
        setHasMore(messageData.hasMore);
        markChatRead(chatId).catch(() => {}); // not critical: the badge just stays a bit longer
      } catch (err) {
        if (!ignore) setError(err.message);
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [chatId]);

  // Live events for THIS chat.
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    let typingTimer;

    function handleNew({ conversationId, message }) {
      if (conversationId !== chatId) return;
      // My own message arrives twice (the POST answer and the socket), so skip copies.
      setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
      if (message.sender !== myId) {
        setIsOtherTyping(false);
        markChatRead(chatId).catch(() => {}); // I'm looking at it, so it's read
      }
    }

    function handleTyping({ conversationId }) {
      if (conversationId !== chatId) return;
      setIsOtherTyping(true);
      clearTimeout(typingTimer);
      typingTimer = setTimeout(() => setIsOtherTyping(false), TYPING_SHOWN_MS);
    }

    // The other person read my messages → show "Seen" under them.
    function handleRead({ conversationId, readAt }) {
      if (conversationId !== chatId) return;
      setMessages((prev) => prev.map((m) => (m.sender === myId && !m.readAt ? { ...m, readAt } : m)));
    }

    socket.on('message:new', handleNew);
    socket.on('typing', handleTyping);
    socket.on('messages:read', handleRead);
    return () => {
      clearTimeout(typingTimer);
      socket.off('message:new', handleNew);
      socket.off('typing', handleTyping);
      socket.off('messages:read', handleRead);
    };
  }, [chatId, myId]);

  // Scroll to the newest message when one is added at the bottom.
  const lastMessageId = messages.at(-1)?.id;
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' });
  }, [lastMessageId, isOtherTyping]);

  async function handleLoadOlder() {
    setIsLoadingOlder(true);
    try {
      const data = await getMessages(chatId, messages[0].id);
      setMessages((prev) => [...data.messages, ...prev]);
      setHasMore(data.hasMore);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoadingOlder(false);
    }
  }

  function handleTextChange(event) {
    setText(event.target.value);
    // Tell the other person I'm typing, at most once every 2 seconds.
    const now = Date.now();
    if (now - lastTypingSentRef.current > TYPING_SEND_EVERY_MS) {
      lastTypingSentRef.current = now;
      getSocket()?.emit('typing', { conversationId: chatId });
    }
  }

  async function handleSend(event) {
    event?.preventDefault();
    const body = text.trim();
    if (!body || isSending) return;

    setSendError('');
    setIsSending(true);
    try {
      const message = await sendMessage(chatId, body);
      setText('');
      lastTypingSentRef.current = 0;
      setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
    } catch (err) {
      setSendError(err.message);
    } finally {
      setIsSending(false);
    }
  }

  // Enter sends, Shift + Enter makes a new line.
  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  }

  if (isLoading) return <Spinner />;
  if (error && !chat) {
    return (
      <p className="chat-error" role="alert">
        {error}
      </p>
    );
  }

  const other = chat.otherUser;
  // "Seen" goes under my newest message only, once it's read.
  const lastMine = [...messages].reverse().find((m) => m.sender === myId);

  return (
    <section className="chat-window" aria-label={`Chat with u/${other.username}`}>
      <header className="chat-window-header">
        <Link to="/chat" className="chat-back" aria-label="Back to chats">
          ←
        </Link>
        <Avatar src={other.avatarUrl} name={other.username} size={32} />
        <Link to={`/u/${other.username}`} className="chat-list-name">
          u/{other.username}
        </Link>
      </header>

      <div className="chat-messages">
        {hasMore && (
          <Button variant="secondary" size="sm" onClick={handleLoadOlder} loading={isLoadingOlder}>
            Load older messages
          </Button>
        )}
        {messages.length === 0 && <p className="chat-note">Say hi to u/{other.username}!</p>}

        {messages.map((message) => {
          const isMine = message.sender === myId;
          return (
            <div key={message.id} className={isMine ? 'chat-row chat-row-mine' : 'chat-row'}>
              <p className={isMine ? 'chat-bubble chat-bubble-mine' : 'chat-bubble'}>{message.body}</p>
              <span className="chat-note">
                {timeAgo(message.createdAt)}
                {message === lastMine && message.readAt && ' · Seen'}
              </span>
            </div>
          );
        })}

        {isOtherTyping && <p className="chat-note chat-typing">u/{other.username} is typing…</p>}
        <div ref={bottomRef} />
      </div>

      <form className="chat-send" onSubmit={handleSend}>
        <textarea
          className="chat-send-input"
          aria-label="Message"
          placeholder="Write a message"
          rows={1}
          maxLength={2000}
          value={text}
          onChange={handleTextChange}
          onKeyDown={handleKeyDown}
        />
        <Button type="submit" loading={isSending} disabled={!text.trim()}>
          Send
        </Button>
      </form>
      {sendError && (
        <p className="chat-error" role="alert">
          {sendError}
        </p>
      )}
    </section>
  );
}
