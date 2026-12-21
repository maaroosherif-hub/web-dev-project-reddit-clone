import { useParams } from 'react-router';
import { useAuth } from '../../context/authContext.js';
import { ChatList } from '../../components/Chat/ChatList.jsx';
import { ChatWindow } from '../../components/Chat/ChatWindow.jsx';
import { Button } from '../../components/ui/Button/Button.jsx';
import './ChatPage.css';

// /chat            the inbox
// /chat/:chatId    the inbox + one open chat
// On phones only one side shows at a time: the list, or the open chat.
export function ChatPage() {
  const { chatId } = useParams();
  const { user, openAuthModal } = useAuth(); // user is null for a guest

  if (!user) {
    return (
      <div className="chat-page-guest">
        <h1>Chat</h1>
        <p>Log in to message other users.</p>
        <Button onClick={() => openAuthModal('login')}>Log In</Button>
      </div>
    );
  }

  return (
    <div className={chatId ? 'chat-page chat-page-open' : 'chat-page'}>
      <div className="chat-page-list">
        <ChatList myId={user.id} />
      </div>
      <div className="chat-page-window">
        {chatId ? (
          // key: a different chat = a fresh window (no messages left over from the last one)
          <ChatWindow key={chatId} chatId={chatId} myId={user.id} />
        ) : (
          <p className="chat-note chat-page-empty">Pick a chat, or start a new one.</p>
        )}
      </div>
    </div>
  );
}
