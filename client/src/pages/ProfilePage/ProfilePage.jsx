import { useParams } from 'react-router';

// A user's profile, e.g. /u/omar (built later in O11).
export function ProfilePage() {
  const { username } = useParams();

  return <h1>u/{username}</h1>;
}
