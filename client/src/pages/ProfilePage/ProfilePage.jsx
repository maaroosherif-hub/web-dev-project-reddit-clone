import { useParams } from 'react-router';

// Profile page. Placeholder: Team 2 builds the real one.
export function ProfilePage() {
  // For the URL /u/omar, useParams() returns { username: 'omar' }.
  const { username } = useParams();
  return <h1>u/{username}</h1>;
}
