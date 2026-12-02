import { useSearchParams } from 'react-router';
import { PageLayout } from '../../components/PageLayout/PageLayout.jsx';

// Create a post. Omar builds it in slice 1.
// /submit?community=webdev preselects the community.
export function CreatePostPage() {
  const [searchParams] = useSearchParams();
  const community = searchParams.get('community');
  return (
    <PageLayout>
      <h1>Create post{community ? ` in r/${community}` : ''}</h1>
    </PageLayout>
  );
}
