import { useState } from 'react';
import { changePassword } from '../../api/api.js';
import { isPasswordValid } from '../../utils/validateAuth.js';
import { Input } from '../ui/Input/Input.jsx';
import { Button } from '../ui/Button/Button.jsx';
import { PasswordChecklist } from '../PasswordChecklist/PasswordChecklist.jsx';
import './ChangePasswordForm.css';

// Settings → Change password. Asks for the current password first,
// so someone who finds your laptop logged in can't lock you out.
export function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false); // pressed the button once
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Field errors, shown after the first press (not while you're still typing).
  const currentError = isSubmitted && !currentPassword ? 'Enter your current password' : '';
  const newError = isSubmitted && !isPasswordValid(newPassword) ? 'Your password needs everything below' : '';
  const confirmError =
    isSubmitted && confirmPassword !== newPassword ? "The two new passwords don't match" : '';

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitted(true);
    setMessage('');
    if (!currentPassword || !isPasswordValid(newPassword) || confirmPassword !== newPassword) return;

    setIsSaving(true);
    setError('');
    try {
      await changePassword(currentPassword, newPassword);
      // Done: empty the form so the passwords don't stay on the screen.
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setIsSubmitted(false);
      setMessage('Password changed. Use the new one next time you log in.');
    } catch (err) {
      setError(err.message); // e.g. "Your current password is wrong"
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="change-password-form" onSubmit={handleSubmit} noValidate>
      <Input
        label="Current password"
        type="password"
        value={currentPassword}
        onChange={(event) => setCurrentPassword(event.target.value)}
        error={currentError}
        autoComplete="current-password"
      />

      <div>
        <Input
          label="New password"
          type="password"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          error={newError}
          autoComplete="new-password"
        />
        <PasswordChecklist password={newPassword} />
      </div>

      <Input
        label="Confirm new password"
        type="password"
        value={confirmPassword}
        onChange={(event) => setConfirmPassword(event.target.value)}
        error={confirmError}
        autoComplete="new-password"
      />

      {message && <p className="change-password-form-success">{message}</p>}
      {error && (
        <p className="change-password-form-error" role="alert">
          {error}
        </p>
      )}

      <div>
        <Button type="submit" loading={isSaving}>
          Change password
        </Button>
      </div>
    </form>
  );
}
