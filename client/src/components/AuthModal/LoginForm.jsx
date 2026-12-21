import { useState } from 'react';
import { useAuth } from '../../context/authContext.js';
import { Input } from '../ui/Input/Input.jsx';
import { Button } from '../ui/Button/Button.jsx';

// The Log In view of AuthModal. Styles are in AuthModal.css.
// onSwitch: go to Sign Up.  onForgot: go to "Reset your password".
export function LoginForm({ notice, onSwitch, onForgot }) {
  const { login } = useAuth();
  const [emailOrUsername, setEmailOrUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault(); // a form would normally reload the page

    if (!emailOrUsername.trim() || !password) {
      setError('Enter your email or username and your password');
      return;
    }

    setIsSending(true);
    setError('');
    try {
      await login(emailOrUsername.trim(), password);
      // Success: AuthProvider saves the token and closes the popup (this form disappears).
    } catch (err) {
      setError(err.message); // e.g. "Invalid username or password", "Too many attempts..."
      setIsSending(false);
    }
  }

  return (
    // noValidate: we show our own messages instead of the browser's bubbles.
    <form className="auth-modal-form" onSubmit={handleSubmit} noValidate>
      {notice && <p className="auth-modal-notice">{notice}</p>}

      <Input
        label="Email or username"
        value={emailOrUsername}
        onChange={(event) => setEmailOrUsername(event.target.value)}
        autoComplete="username"
        autoFocus
      />
      <Input
        label="Password"
        type="password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        autoComplete="current-password"
      />
      <button type="button" className="auth-modal-link auth-modal-forgot" onClick={onForgot}>
        Forgot password?
      </button>

      {error && (
        <p className="auth-modal-error" role="alert">
          {error}
        </p>
      )}

      <Button type="submit" fullWidth loading={isSending}>
        Log In
      </Button>

      <p className="auth-modal-switch">
        New here?{' '}
        <button type="button" className="auth-modal-link" onClick={onSwitch}>
          Sign Up
        </button>
      </p>
    </form>
  );
}
