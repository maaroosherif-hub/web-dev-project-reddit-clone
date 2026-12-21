import { useEffect, useState } from 'react';
import { getSavedPosts } from '../../api/api.js';
import { useAuth } from '../../context/authContext.js';
import { PageLayout } from '../../components/PageLayout/PageLayout.jsx';
import { PostCard } from '../../components/posts/PostCard/PostCard.jsx';
import { SaveButton } from '../../components/SaveButton/SaveButton.jsx';
import { Button } from '../../components/ui/Button/Button.jsx';
import { Spinner } from '../../components/ui/Spinner/Spinner.jsx';
import './SavedPage.css';

// /saved: the posts I saved, the last one I saved first, with a Load more button.
export function SavedPage() {
  const { user, openAuthModal } = useAuth(); // user is null for a guest
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1); // the page we want
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0); // bump it to load again ("Try again")

  useEffect(() => {
    if (!user) return; // nothing to load: the page below asks them to log in
    let ignore = false;

    async function load() {
      setIsLoading(true);
      setError('');
      try {
        const data = await getSavedPosts(page);
        if (ignore) return;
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
  }, [page, reloadKey, user]);

  // Unsaving keeps the post on the page, so a wrong click can be undone with Save.
  // It's gone the next time the page loads.

  if (!user) {
    return (
      <PageLayout>
        <h1 className="saved-page-title">Saved posts</h1>
        <p>Log in to see the posts you saved.</p>
        <Button onClick={() => openAuthModal('login')}>Log In</Button>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <h1 className="saved-page-title">Saved posts</h1>

      <section className="saved-page-list" aria-label="Saved posts">
        {posts.map((post) => (
          <PostCard key={post.id} post={post} actions={<SaveButton postId={post.id} isSaved={post.isSaved} />} />
        ))}

        {isLoading && <Spinner />}

        {error && (
          <div className="saved-page-message" role="alert">
            <p className="saved-page-error">Couldn't load saved posts: {error}</p>
            <Button variant="secondary" onClick={() => setReloadKey((key) => key + 1)}>
              Try again
            </Button>
          </div>
        )}

        {!isLoading && !error && posts.length === 0 && !hasMore && (
          <div className="saved-page-message">
            <h2>No saved posts yet</h2>
            <p>Press Save under a post to keep it here.</p>
          </div>
        )}

        {!isLoading && !error && hasMore && (
          <Button variant="secondary" onClick={() => setPage(page + 1)}>
            Load more
          </Button>
        )}
      </section>
    </PageLayout>
  );
}
