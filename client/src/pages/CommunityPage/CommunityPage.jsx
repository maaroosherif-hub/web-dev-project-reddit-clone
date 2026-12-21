import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { getCommunity } from '../../api/api.js';
import { CommunityAbout } from '../../components/CommunityAbout/CommunityAbout.jsx';
import { CommunityHeader } from '../../components/CommunityHeader/CommunityHeader.jsx';
import { CommunityPosts } from '../../components/CommunityPosts/CommunityPosts.jsx';
import { PageLayout } from '../../components/PageLayout/PageLayout.jsx';
import { Spinner } from '../../components/ui/Spinner/Spinner.jsx';
import './CommunityPage.css';

// Community page: header, posts, and the about/rules box.
// onMembershipChange: tells App to refresh the joined list in the sidebar.
export function CommunityPage({ onMembershipChange }) {
  // For the URL /r/webdev, useParams() returns { name: 'webdev' }.
  const { name } = useParams();
  const [community, setCommunity] = useState(null); // null = still loading
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false; // true if we moved to another community before the answer came

    async function load() {
      setCommunity(null);
      setError('');
      try {
        const data = await getCommunity(name);
        if (!ignore) setCommunity(data);
      } catch (err) {
        if (!ignore) setError(err.message);
      }
    }

    load();
    return () => {
      ignore = true;
    };
  }, [name]);

  // changes: { memberCount, isMember } from the server.
  function handleMembershipChange(changes) {
    setCommunity((prev) => ({ ...prev, ...changes }));
    onMembershipChange();
  }

  if (error) {
    return (
      <PageLayout>
        <h1>r/{name}</h1>
        <p role="alert">{error}</p>
        <Link to="/">Go home</Link>
      </PageLayout>
    );
  }

  if (!community) {
    return (
      <PageLayout>
        <Spinner />
      </PageLayout>
    );
  }

  return (
    <PageLayout aside={<CommunityAbout community={community} />}>
      {/* key: start fresh (no old error or spinner) when the community changes */}
      <CommunityHeader key={community.id} community={community} onChange={handleMembershipChange} />

      {/* PageLayout hides the right column on small screens, so show the box here instead. */}
      <details className="community-page-about">
        <summary>About and rules</summary>
        <CommunityAbout community={community} />
      </details>

      <CommunityPosts key={`posts-${community.id}`} community={community} />
    </PageLayout>
  );
}
