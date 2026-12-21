import { useState } from 'react';
import { useNavigate } from 'react-router';
import { joinCommunity, leaveCommunity } from '../../api/api.js';
import { useRequireLogin } from '../../context/authContext.js';
import { Avatar } from '../ui/Avatar/Avatar.jsx';
import { Button } from '../ui/Button/Button.jsx';
import './CommunityHeader.css';

// Top of the community page: banner, icon, name, member count and the Join button.
// onChange({ memberCount, isMember }): called after joining or leaving.
export function CommunityHeader({ community, onChange }) {
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const requireLogin = useRequireLogin(); // logged out → opens the Log In popup instead
  const { name, iconUrl, bannerUrl, memberCount, isMember, isModerator, isBanned } = community;

  async function handleJoinClick() {
    setError('');
    setIsSaving(true);
    try {
      onChange(isMember ? await leaveCommunity(name) : await joinCommunity(name));
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <header className="community-header">
      <div className="community-header-banner">{bannerUrl && <img src={bannerUrl} alt="" />}</div>

      <div className="community-header-row">
        <div className="community-header-icon">
          <Avatar src={iconUrl} name={name} size={64} />
        </div>
        <div className="community-header-info">
          <h1 className="community-header-name">r/{name}</h1>
          <span className="community-header-count">
            {memberCount} {memberCount === 1 ? 'member' : 'members'}
          </span>
        </div>

        {/* The moderator can't leave their own community, so they get Mod tools instead. */}
        {isModerator ? (
          <Button variant="secondary" onClick={() => navigate(`/r/${name}/mod`)}>
            Mod tools
          </Button>
        ) : (
          <Button
            variant={isMember ? 'secondary' : 'primary'}
            onClick={() => requireLogin(handleJoinClick)}
            loading={isSaving}
            disabled={isBanned}
          >
            {isMember ? 'Leave' : 'Join'}
          </Button>
        )}
      </div>

      {isBanned && <p className="community-header-error">You are banned from this community.</p>}
      {error && (
        <p className="community-header-error" role="alert">
          {error}
        </p>
      )}
    </header>
  );
}
