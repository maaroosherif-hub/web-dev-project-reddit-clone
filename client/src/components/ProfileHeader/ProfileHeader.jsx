import { useNavigate } from 'react-router';
import { Avatar } from '../ui/Avatar/Avatar.jsx';
import { Button } from '../ui/Button/Button.jsx';
import { MessageButton } from '../Chat/MessageButton.jsx';
import './ProfileHeader.css';

// The top of a profile: picture, names, and "Edit profile" on your own profile.
// profile = the answer of getProfile() (see api.js).
export function ProfileHeader({ profile }) {
  const navigate = useNavigate();
  const { username, displayName, avatarUrl, bio, createdAt, postCount, commentCount, isMe } = profile;
  const cakeDay = new Date(createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

  return (
    <section className="profile-header">
      <div className="profile-header-top">
        <Avatar src={avatarUrl} name={username} size={72} />
        <div className="profile-header-names">
          <h1 className="profile-header-title">{displayName || username}</h1>
          <p className="profile-header-username">u/{username}</p>
        </div>
        {/* isMe only decides if the button shows. The server checks the token on save. */}
        {isMe ? (
          <Button variant="secondary" onClick={() => navigate('/settings')}>
            Edit profile
          </Button>
        ) : (
          <MessageButton username={username} />
        )}
      </div>

      {/* Phones and tablets have no right column (no About box), so the details go here. */}
      <div className="profile-header-details">
        {bio && <p className="profile-header-bio">{bio}</p>}
        <p className="profile-header-stats">
          {postCount} {postCount === 1 ? 'post' : 'posts'} · {commentCount}{' '}
          {commentCount === 1 ? 'comment' : 'comments'} · Cake day {cakeDay}
        </p>
      </div>
    </section>
  );
}
