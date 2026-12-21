import { useEffect, useState } from 'react';
import { useAuth } from '../../context/authContext.js';
import { checkUsername } from '../../api/api.js';
import { validateEmail, validateUsername, isPasswordValid } from '../../utils/validateAuth.js';
import { Input } from '../ui/Input/Input.jsx';
import { Button } from '../ui/Button/Button.jsx';
import { PasswordChecklist } from '../PasswordChecklist/PasswordChecklist.jsx';

// The Sign Up view of AuthModal, in 2 steps like Reddit:
//   step 'email'   → your email, then Continue
//   step 'details' → username (checked while you type) + password (live checklist)
// Styles are in AuthModal.css.
export function SignupForm({ onSwitch }) {
  const { signup } = useAuth();
  const [step, setStep] = useState('email');

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');

  const [username, setUsername] = useState('');
  const [isUsernameTouched, setIsUsernameTouched] = useState(false); // left the field once
  // The server's last answer about a name: { name, available, message }
  const [nameCheck, setNameCheck] = useState({ name: '', available: false, message: '' });

  const [password, setPassword] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false); // pressed Sign Up once
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);

  // Worked out from what's typed on every render (no state needed).
  const name = username.trim().toLowerCase();
  const formatProblem = name ? validateUsername(name) : 'Choose a username';
  const isCheckedNow = nameCheck.name === name; // the answer is about what's typed NOW

  // Ask the server "is this name free?" 0.4 s after you stop typing.
  // Each key press cancels the previous timer (the cleanup), so we don't
  // send a request for every letter. This is called "debouncing".
  useEffect(() => {
    if (formatProblem) return; // a name that breaks the rules: no need to ask
    let ignore = false;

    const timer = setTimeout(async () => {
      try {
        const answer = await checkUsername(name);
        if (!ignore) setNameCheck({ name, available: answer.available, message: answer.message });
      } catch {
        // Couldn't ask. Not a problem: Sign Up checks again anyway.
      }
    }, 400);

    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [name, formatProblem]);

  // What to show under the username field.
  let usernameError = '';
  if (formatProblem && (isUsernameTouched || isSubmitted)) usernameError = formatProblem;
  else if (isCheckedNow && !nameCheck.available) usernameError = nameCheck.message;
  let usernameStatus = '';
  if (!formatProblem && isCheckedNow && nameCheck.available) usernameStatus = '✓ Available';
  else if (!formatProblem && !isCheckedNow) usernameStatus = 'Checking…';

  function handleContinue(event) {
    event.preventDefault();
    const problem = validateEmail(email);
    setEmailError(problem);
    if (!problem) setStep('details');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitted(true);
    if (formatProblem || (isCheckedNow && !nameCheck.available) || !isPasswordValid(password)) return;

    setIsSending(true);
    setError('');
    try {
      await signup(name, email.trim(), password);
      // Success: you're logged in and the popup closes (AuthProvider).
    } catch (err) {
      setIsSending(false);
      // "That email is taken" / "Enter a valid email" belong to step 1: go back there.
      if (/email/i.test(err.message)) {
        setEmailError(err.message);
        setStep('email');
      } else {
        setError(err.message);
      }
    }
  }

  if (step === 'email') {
    return (
      <form className="auth-modal-form" onSubmit={handleContinue} noValidate>
        <p className="auth-modal-intro">Join the community. It takes less than a minute.</p>
        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setEmailError(''); // the error goes away as soon as you fix it
          }}
          error={emailError}
          autoComplete="email"
          autoFocus
        />
        <Button type="submit" fullWidth>
          Continue
        </Button>
        <p className="auth-modal-switch">
          Already have an account?{' '}
          <button type="button" className="auth-modal-link" onClick={onSwitch}>
            Log In
          </button>
        </p>
      </form>
    );
  }

  return (
    <form className="auth-modal-form" onSubmit={handleSubmit} noValidate>
      <button type="button" className="auth-modal-back" onClick={() => setStep('email')}>
        ← {email.trim()}
      </button>

      <div>
        <Input
          label="Username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          onBlur={() => setIsUsernameTouched(true)}
          error={usernameError}
          maxLength={20}
          autoComplete="username"
          autoFocus
        />
        {usernameStatus && !usernameError && <p className="auth-modal-status">{usernameStatus}</p>}
      </div>

      <div>
        <Input
          label="Password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={isSubmitted && !isPasswordValid(password) ? 'Your password needs everything below' : ''}
          autoComplete="new-password"
        />
        <PasswordChecklist password={password} />
      </div>

      {error && (
        <p className="auth-modal-error" role="alert">
          {error}
        </p>
      )}

      <Button type="submit" fullWidth loading={isSending}>
        Sign Up
      </Button>
    </form>
  );
}
