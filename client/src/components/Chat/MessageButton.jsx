import { useState } from 'react';
import { useNavigate } from 'react-router';
import { startChat } from '../../api/api.js';
import { useRequireLogin } from '../../context/authContext.js';
import { Button } from '../ui/Button/Button.jsx';

// "Message" on someone's profile: opens (or makes) my chat with them.
export function MessageButton({ username }) {
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const requireLogin = useRequireLogin(); // logged out → opens the Log In popup instead

  async function handleClick() {
    setError('');
    setIsStarting(true);
    try {
      const chat = await startChat(username);
      navigate(`/chat/${chat.id}`);
    } catch (err) {
      setError(err.message);
      setIsStarting(false);
    }
  }

  return (
    <Button variant="secondary" onClick={() => requireLogin(handleClick)} loading={isStarting} title={error || undefined}>
      {error ? "Couldn't open chat" : 'Message'}
    </Button>
  );
}
