import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../../context/authContext.js';
import { isPasswordValid } from '../../utils/validateAuth.js';
import { PageLayout } from '../../components/PageLayout/PageLayout.jsx';
import { PasswordChecklist } from '../../components/PasswordChecklist/PasswordChecklist.jsx';
import { Input } from '../../components/ui/Input/Input.jsx';
import { Button } from '../../components/ui/Button/Button.jsx';
import './ResetPasswordPage.css';

// /reset-password?code=...  — the page the reset link opens (forgot password, step 2).
export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const code = searchParams.get('code') ?? ''; // the secret part of the link
  const navigate = useNavigate();
  const { resetPassword, openAuthModal } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false); // pressed the button once
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  // Field errors, shown after the first press (not while still typing).
  const passwordError = isSubmitted && !isPasswordValid(password) ? 'Your password needs everything below' : '';
  const confirmError = isSubmitted && confirmPassword !== password ? "The two passwords don't match" : '';

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitted(true);
    if (!isPasswordValid(password) || confirmPassword !== password) return;

    setIsSaving(true);
    setError('');
    try {
      await resetPassword(code, password); // saves it AND logs you in
      // replace: the Back button won't come back to this used link.
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message); // e.g. "This reset link is wrong or has expired..."
      setIsSaving(false);
    }
  }

  return (
    <PageLayout>
      <div className="reset-password-page">
        <h1 className="reset-password-page-title">Choose a new password</h1>

        {!code ? (
          <p className="reset-password-page-error" role="alert">
            This link is incomplete. Open the whole link from the email, or ask for a new one.
          </p>
        ) : (
          <form className="reset-password-page-form" onSubmit={handleSubmit} noValidate>
            <div>
              <Input
                label="New password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                error={passwordError}
                autoComplete="new-password"
                autoFocus
              />
              <PasswordChecklist password={password} />
            </div>

            <Input
              label="Confirm new password"
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              error={confirmError}
              autoComplete="new-password"
            />

            {error && (
              <p className="reset-password-page-error" role="alert">
                {error}
              </p>
            )}

            <Button type="submit" fullWidth loading={isSaving}>
              Save new password
            </Button>
          </form>
        )}

        <button type="button" className="reset-password-page-link" onClick={() => openAuthModal('forgot')}>
          Ask for a new link
        </button>
      </div>
    </PageLayout>
  );
}
