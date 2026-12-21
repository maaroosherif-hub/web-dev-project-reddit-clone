import { getUserPosts } from '../../api/api.js';
import { usePagedList } from '../../utils/usePagedList.js';
import { PostCard } from '../posts/PostCard/PostCard.jsx';
import { Button } from '../ui/Button/Button.jsx';
import { Spinner } from '../ui/Spinner/Spinner.jsx';
import './ProfilePosts.css';

// The Posts tab of a profile: the user's posts, newest first, 10 at a time.
export function ProfilePosts({ username }) {
  // usePagedList does the loading; we only say how to get one page.
  const { items, isLoading, error, hasMore, loadMore, retry } = usePagedList(async (page) => {
    const data = await getUserPosts(username, page);
    return { items: data.posts, hasMore: data.hasMore };
  });

  return (
    <section className="profile-posts" aria-label={`Posts by u/${username}`}>
      {items.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}

      {isLoading && <Spinner />}

      {error && (
        <div className="profile-posts-message" role="alert">
          <p className="profile-posts-error">Couldn't load posts: {error}</p>
          <Button variant="secondary" onClick={retry}>
            Try again
          </Button>
        </div>
      )}

      {!isLoading && !error && items.length === 0 && (
        <p className="profile-posts-message">u/{username} hasn't posted yet.</p>
      )}

      {!isLoading && !error && hasMore && (
        <Button variant="secondary" onClick={loadMore}>
          Load more
        </Button>
      )}
    </section>
  );
}
