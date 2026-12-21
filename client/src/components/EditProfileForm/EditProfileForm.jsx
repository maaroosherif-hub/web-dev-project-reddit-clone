import { useId, useState } from 'react';
import { useAuth } from '../../context/authContext.js';
import { updateMyProfile } from '../../api/api.js';
import { Input } from '../ui/Input/Input.jsx';
import { Button } from '../ui/Button/Button.jsx';
import { Avatar } from '../ui/Avatar/Avatar.jsx';
import './EditProfileForm.css';

// Same rule as the server: empty, or a normal web address.
const isPictureLinkOk = (link) => !link.trim() || /^https?:\/\/\S+$/i.test(link.trim());

// Settings → Profile: display name, About and picture link.
export function EditProfileForm() {
  const { user, updateUser } = useAuth();
  // The form starts with what's saved now.
  const [displayName, setDisplayName] = useState(user.displayName);
  const [bio, setBio] = useState(user.bio);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState(''); // "Profile saved"
  const [error, setError] = useState('');
  const bioId = useId(); // links the About label to its textarea

  const hasChanges = displayName !== user.displayName || bio !== user.bio || avatarUrl !== user.avatarUrl;
  const pictureError = isPictureLinkOk(avatarUrl) ? '' : 'Use a link that starts with http:// or https://';

  async function handleSubmit(event) {
    event.preventDefault();
    if (pictureError) return;

    setIsSaving(true);
    setMessage('');
    setError('');
    try {
      const data = await updateMyProfile({ displayName, bio, avatarUrl });
      updateUser(data.user); // the navbar picture changes right away
      // The server trims spaces, so show exactly what was saved.
      setDisplayName(data.user.displayName);
      setBio(data.user.bio);
      setAvatarUrl(data.user.avatarUrl);
      setMessage('Profile saved');
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="edit-profile-form" onSubmit={handleSubmit} noValidate>
      <Input
        label="Display name (optional)"
        value={displayName}
        onChange={(event) => setDisplayName(event.target.value)}
        maxLength={30}
        placeholder={user.username}
      />

      {/* Uses Input's styles (Input.css has a rule for textarea.input-field). */}
      <div className="input">
        <label className="input-label" htmlFor={bioId}>
          About (optional)
        </label>
        <textarea
          id={bioId}
          className="input-field"
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          maxLength={200}
          rows={4}
        />
        <div className="input-footer">
          <span className="input-counter">{bio.length}/200</span>
        </div>
      </div>

      <div className="edit-profile-form-picture">
        <Avatar src={pictureError ? '' : avatarUrl.trim()} name={user.username} size={56} />
        <div className="edit-profile-form-picture-field">
          <Input
            label="Picture link (optional)"
            type="url"
            value={avatarUrl}
            onChange={(event) => setAvatarUrl(event.target.value)}
            error={pictureError}
            placeholder="https://..."
          />
        </div>
      </div>

      {message && <p className="edit-profile-form-success">{message}</p>}
      {error && (
        <p className="edit-profile-form-error" role="alert">
          {error}
        </p>
      )}

      <div>
        <Button type="submit" loading={isSaving} disabled={!hasChanges}>
          Save profile
        </Button>
      </div>
    </form>
  );
}
