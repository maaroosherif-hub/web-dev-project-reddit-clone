import './ProfileAbout.css';

// The box on the right of a profile (desktop only, like CommunityAbout).
// profile = the answer of getProfile() (see api.js).
export function ProfileAbout({ profile }) {
  const { username, displayName, bio, createdAt, postCount, commentCount, isMe } = profile;
  const cakeDay = new Date(createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

  // An empty About: tell the owner how to fill it, tell visitors there's nothing.
  let bioText = bio;
  if (!bio) bioText = isMe ? 'Add an About in Settings so people know who you are.' : 'No About yet.';

  return (
    <section className="profile-about">
      <h2 className="profile-about-heading">{displayName || `u/${username}`}</h2>
      <p className="profile-about-bio">{bioText}</p>

      <dl className="profile-about-stats">
        <div>
          <dt>Posts</dt>
          <dd>{postCount}</dd>
        </div>
        <div>
          <dt>Comments</dt>
          <dd>{commentCount}</dd>
        </div>
        <div>
          <dt>Cake day</dt>
          <dd>{cakeDay}</dd>
        </div>
      </dl>
    </section>
  );
}
