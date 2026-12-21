import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { getProfile } from '../../api/api.js';
import { PageLayout } from '../../components/PageLayout/PageLayout.jsx';
import { ProfileHeader } from '../../components/ProfileHeader/ProfileHeader.jsx';
import { ProfileAbout } from '../../components/ProfileAbout/ProfileAbout.jsx';
import { ProfileOverview } from '../../components/ProfileOverview/ProfileOverview.jsx';
import { ProfilePosts } from '../../components/ProfilePosts/ProfilePosts.jsx';
import { ProfileComments } from '../../components/ProfileComments/ProfileComments.jsx';
import { Button } from '../../components/ui/Button/Button.jsx';
import { Spinner } from '../../components/ui/Spinner/Spinner.jsx';
import './ProfilePage.css';

// The tabs under the header. The open tab is in the URL (?tab=posts), so a tab
// can be shared as a link and the Back button works.
const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'posts', label: 'Posts' },
  { id: 'comments', label: 'Comments' },
];

// /u/:username — anyone's profile (Team 2).
export function ProfilePage() {
  // For the URL /u/marwan, useParams() returns { username: 'marwan' }.
  const { username } = useParams();
  const [searchParams] = useSearchParams();
  const askedTab = searchParams.get('tab');
  const tab = TABS.some((t) => t.id === askedTab) ? askedTab : 'overview';

  const [profile, setProfile] = useState(null);
  const [isNotFound, setIsNotFound] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0); // bump it to load again ("Try again")

  // Load the profile. Runs again when you go from one profile to another.
  useEffect(() => {
    let ignore = false;

    async function load() {
      setProfile(null);
      setIsNotFound(false);
      setError('');
      try {
        const data = await getProfile(username);
        if (!ignore) setProfile(data);
      } catch (err) {
        if (ignore) return;
        if (err.status === 404) setIsNotFound(true);
        else setError(err.message);
      }
    }

    load();
    return () => {
      ignore = true;
    };
  }, [username, reloadKey]);

  if (isNotFound) {
    return (
      <PageLayout>
        <div className="profile-page-message">
          <h1>Sorry, nobody goes by u/{username}</h1>
          <p>Check the spelling, or the account may not exist any more.</p>
          <Link to="/">Go to the home page</Link>
        </div>
      </PageLayout>
    );
  }

  if (error) {
    return (
      <PageLayout>
        <div className="profile-page-message" role="alert">
          <p className="profile-page-error">Couldn't load this profile: {error}</p>
          <Button variant="secondary" onClick={() => setReloadKey((key) => key + 1)}>
            Try again
          </Button>
        </div>
      </PageLayout>
    );
  }

  if (!profile) {
    return (
      <PageLayout>
        <Spinner />
      </PageLayout>
    );
  }

  return (
    <PageLayout aside={<ProfileAbout profile={profile} />}>
      <ProfileHeader profile={profile} />

      <nav className="profile-page-tabs" aria-label="Profile sections">
        {TABS.map((t) => (
          <Link
            key={t.id}
            to={t.id === 'overview' ? `/u/${profile.username}` : `/u/${profile.username}?tab=${t.id}`}
            className={t.id === tab ? 'profile-page-tab profile-page-tab-active' : 'profile-page-tab'}
            aria-current={t.id === tab ? 'page' : undefined}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {/* key={profile.username}: a different user = a fresh list from page 1. */}
      {tab === 'overview' && <ProfileOverview key={profile.username} username={profile.username} />}
      {tab === 'posts' && <ProfilePosts key={profile.username} username={profile.username} />}
      {tab === 'comments' && <ProfileComments key={profile.username} username={profile.username} />}
    </PageLayout>
  );
}
