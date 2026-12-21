import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { getCommunityPosts, removeCommunityPost } from '../../api/api.js';
import { PostCard } from '../posts/PostCard/PostCard.jsx';
import { SaveButton } from '../SaveButton/SaveButton.jsx';
import { Button } from '../ui/Button/Button.jsx';
import { Spinner } from '../ui/Spinner/Spinner.jsx';
import './CommunityPosts.css';

// The community's posts, newest first, with a Load more button.
// Moderators also get a Remove button under each post.
export function CommunityPosts({ community }) {
  const { name, isMember, isModerator, isBanned } = community;
  const navigate = useNavigate();
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1); // the page we want
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0); // bump it to load again ("Try again")
  const [removingId, setRemovingId] = useState('');
  const [removeError, setRemoveError] = useState('');

  useEffect(() => {
    let ignore = false;

    async function load() {
      setIsLoading(true);
      setError('');
      try {
        const data = await getCommunityPosts(name, page);
        if (ignore) return;
        // A new post pushes the others down, so the next page can repeat one we already have.
        setPosts((prev) => [...prev, ...data.posts.filter((post) => !prev.some((p) => p.id === post.id))]);
        setHasMore(data.hasMore);
      } catch (err) {
        if (!ignore) setError(err.message);
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    load();
    return () => {
      ignore = true;
    };
  }, [name, page, reloadKey]);

  async function handleRemove(postId) {
    if (!window.confirm('Remove this post from the community?')) return;
    setRemoveError('');
    setRemovingId(postId);
    try {
      await removeCommunityPost(name, postId);
      // Removing moves the later posts up one place, so "Load more" would skip one.
      // Loading from page 1 again keeps the list right.
      setPosts([]);
      setPage(1);
      setReloadKey((key) => key + 1);
    } catch (err) {
      setRemoveError(err.message);
    } finally {
      setRemovingId('');
    }
  }

  return (
    <section className="community-posts" aria-label="Posts">
      {/* Only members: the create page lists just the communities you joined. */}
      {isMember && !isBanned && (
        <div className="community-posts-top">
          <Button onClick={() => navigate(`/submit?community=${name}`)}>Create Post</Button>
        </div>
      )}

      {removeError && (
        <p className="community-posts-error" role="alert">
          {removeError}
        </p>
      )}

      {posts.map((post) => (
        <div key={post.id}>
          <PostCard post={post} actions={<SaveButton postId={post.id} isSaved={post.isSaved} />} />
          {isModerator && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleRemove(post.id)}
              loading={removingId === post.id}
              disabled={Boolean(removingId)}
            >
              Remove post
            </Button>
          )}
        </div>
      ))}

      {isLoading && <Spinner />}

      {error && (
        <div className="community-posts-message" role="alert">
          <p className="community-posts-error">Couldn't load posts: {error}</p>
          <Button variant="secondary" onClick={() => setReloadKey((key) => key + 1)}>
            Try again
          </Button>
        </div>
      )}

      {!isLoading && !error && posts.length === 0 && !hasMore && (
        <div className="community-posts-message">
          <h2>No posts yet</h2>
          <p>{isMember ? 'Be the first to post here.' : 'Join the community to post here.'}</p>
        </div>
      )}

      {!isLoading && !error && hasMore && (
        <Button variant="secondary" onClick={() => setPage(page + 1)}>
          Load more
        </Button>
      )}
    </section>
  );
}
