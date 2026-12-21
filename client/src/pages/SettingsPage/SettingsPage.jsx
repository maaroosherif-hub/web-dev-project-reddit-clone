import { Link } from 'react-router';
import { useAuth } from '../../context/authContext.js';
import { PageLayout } from '../../components/PageLayout/PageLayout.jsx';
import { EditProfileForm } from '../../components/EditProfileForm/EditProfileForm.jsx';
import { ChangePasswordForm } from '../../components/ChangePasswordForm/ChangePasswordForm.jsx';
import { Button } from '../../components/ui/Button/Button.jsx';
import './SettingsPage.css';

// /settings — change your profile and your password (Team 2). Logged-in users only.
export function SettingsPage() {
  const { user, openAuthModal } = useAuth();

  if (!user) {
    return (
      <PageLayout>
        <div className="settings-page-message">
          <h1>Settings</h1>
          <p>Log in to change your profile and password.</p>
          <Button onClick={() => openAuthModal('login')}>Log In</Button>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <h1 className="settings-page-title">Settings</h1>
      <p className="settings-page-account">
        Logged in as <Link to={`/u/${user.username}`}>u/{user.username}</Link> ({user.email})
      </p>

      <section className="settings-page-section" aria-labelledby="settings-profile">
        <h2 id="settings-profile" className="settings-page-heading">
          Profile
        </h2>
        <EditProfileForm />
      </section>

      <section className="settings-page-section" aria-labelledby="settings-password">
        <h2 id="settings-password" className="settings-page-heading">
          Change password
        </h2>
        <ChangePasswordForm />
      </section>
    </PageLayout>
  );
}
