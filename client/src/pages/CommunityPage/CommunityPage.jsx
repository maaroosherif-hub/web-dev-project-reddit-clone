import { useParams } from 'react-router';
import { PageLayout } from '../../components/PageLayout/PageLayout.jsx';

// Community page. Placeholder: Taher builds the real one.
export function CommunityPage() {
  // For the URL /r/webdev, useParams() returns { name: 'webdev' }.
  const { name } = useParams();
  return (
    <PageLayout>
      <h1>r/{name}</h1>
    </PageLayout>
  );
}
