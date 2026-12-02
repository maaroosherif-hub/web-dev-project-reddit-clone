import { useSearchParams } from 'react-router';

// Create a post. Omar builds it in slice 1.
// /submit?community=webdev preselects the community.
export function CreatePostPage() {
  const [searchParams] = useSearchParams();
  const community = searchParams.get('community');
  return <h1>Create post{community ? ` in r/${community}` : ''}</h1>;
}
