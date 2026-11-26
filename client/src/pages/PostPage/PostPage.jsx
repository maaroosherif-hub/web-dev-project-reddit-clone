import { useParams } from 'react-router';

// One post with its comments, e.g. /r/webdev/comments/p1 (built later in B5).
export function PostPage() {
  const { communityName, postId } = useParams();

  return (
    <h1>
      Post {postId} in r/{communityName}
    </h1>
  );
}
