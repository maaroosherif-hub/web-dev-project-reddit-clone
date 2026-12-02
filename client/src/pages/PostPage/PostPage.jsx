import { useParams } from 'react-router';
import { PageLayout } from '../../components/PageLayout/PageLayout.jsx';

// One post with its comments. Omar builds it in slice 1.
export function PostPage() {
  const { name, postId } = useParams();
  return (
    <PageLayout>
      <h1>
        Post {postId} in r/{name}
      </h1>
    </PageLayout>
  );
}
