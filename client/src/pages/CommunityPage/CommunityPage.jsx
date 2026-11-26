import { useParams } from 'react-router';

// One community, e.g. /r/webdev (built later in O7).
export function CommunityPage() {
  // useParams() reads the ":communityName" part of the URL.
  const { communityName } = useParams();

  return <h1>r/{communityName}</h1>;
}
