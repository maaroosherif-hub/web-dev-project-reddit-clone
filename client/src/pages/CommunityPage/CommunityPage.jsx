import { useParams } from 'react-router';

// Community page. Placeholder: Taher builds the real one.
export function CommunityPage() {
  // For the URL /r/webdev, useParams() returns { name: 'webdev' }.
  const { name } = useParams();
  return <h1>r/{name}</h1>;
}
