import { useParams } from 'react-router';

// One post with its comments. Omar builds it in slice 1.
export function PostPage() {
  const { name, postId } = useParams();
  return (
    <h1>
      Post {postId} in r/{name}
    </h1>
  );
}
