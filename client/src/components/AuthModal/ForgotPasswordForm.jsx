import { useState } from 'react';
import { forgotPassword } from '../../api/api.js';
import { validateEmail } from '../../utils/validateAuth.js';
import { Input } from '../ui/Input/Input.jsx';
import { Button } from '../ui/Button/Button.jsx';

// The "Reset your password" view of AuthModal (step 1: ask for a link).
// Styles are in AuthModal.css. onBack: go back to Log In.
export function ForgotPasswordForm({ onBack }) {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [error, setError] = useState('');
  const [sentMessage, setSentMessage] = useState(''); // the server's answer after sending
  const [isSending, setIsSending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const problem = validateEmail(email);
    setEmailError(problem);
    if (problem) return;

    setIsSending(true);
    setError('');
    try {
      const data = await forgotPassword(email.trim());
      setSentMessage(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSending(false);
    }
  }

  // After sending: the same message for every email (see forgotPassword on the server).
  if (sentMessage) {
    return (
      <div className="auth-modal-form">
        <p className="auth-modal-notice" role="status">
          {sentMessage}
        </p>
        <Button fullWidth onClick={onBack}>
          Back to Log In
        </Button>
      </div>
    );
  }

  return (
    <form className="auth-modal-form" onSubmit={handleSubmit} noValidate>
      <p className="auth-modal-intro">
        Enter the email you signed up with. We'll send you a link to choose a new password.
      </p>
      <Input
        label="Email"
        type="email"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          setEmailError('');
        }}
        error={emailError}
        autoComplete="email"
        autoFocus
      />

      {error && (
        <p className="auth-modal-error" role="alert">
          {error}
        </p>
      )}

      <Button type="submit" fullWidth loading={isSending}>
        Send reset link
      </Button>

      <p className="auth-modal-switch">
        <button type="button" className="auth-modal-link" onClick={onBack}>
          Back to Log In
        </button>
      </p>
    </form>
  );
}
