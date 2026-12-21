import { useEffect, useRef, useState } from 'react';
import { getFeed } from '../../api/api.js';
import { PageLayout } from '../../components/PageLayout/PageLayout.jsx';
import { PostCard } from '../../components/posts/PostCard/PostCard.jsx';
import { SortTabs } from '../../components/SortTabs/SortTabs.jsx';
import { Button } from '../../components/ui/Button/Button.jsx';
import { Spinner } from '../../components/ui/Spinner/Spinner.jsx';
import './HomePage.css';

// The home feed: posts from the communities you joined. New or Top (day / week / all time).
export function HomePage() {
  const [posts, setPosts] = useState([]);
  const [sort, setSort] = useState('new');
  const [range, setRange] = useState('all');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0); // bump it to load again ("Try again")

  const sentinelRef = useRef(null); // an empty div at the bottom of the list

  // Load the feed whenever sort, range or page changes.
  useEffect(() => {
    let ignore = false;

    async function load() {
      setIsLoading(true);
      setError('');
      try {
        const data = await getFeed(sort, page, range);
        if (ignore) return;
        // page 1 replaces the list; later pages are added at the end (skipping repeats)
        setPosts((prev) =>
          page === 1
            ? data.posts
            : [...prev, ...data.posts.filter((post) => !prev.some((p) => p.id === post.id))]
        );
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
  }, [sort, range, page, reloadKey]);

  // Infinite scroll: when the empty div at the bottom comes into view, load the next page.
  useEffect(() => {
    const element = sentinelRef.current;
    if (!element) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && hasMore && !isLoading && !error) {
        setPage((p) => p + 1);
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasMore, isLoading, error]);

  function changeSort(newSort) {
    setPosts([]);
    setSort(newSort);
    setPage(1);
  }

  function changeRange(newRange) {
    setPosts([]);
    setRange(newRange);
    setPage(1);
  }

  return (
    <PageLayout aside={<p>About Reddit Clone</p>}>
      <div className="feed-toolbar">
        <SortTabs sort={sort} onChange={changeSort} />
        {sort === 'top' && (
          <select
            className="feed-range"
            value={range}
            onChange={(e) => changeRange(e.target.value)}
            aria-label="Top of"
          >
            <option value="day">Today</option>
            <option value="week">This week</option>
            <option value="month">This month</option>
            <option value="year">This year</option>
            <option value="all">All time</option>
          </select>
        )}
      </div>

      {/* The votes are inside PostCard (PostVote), like on every other page. */}
      {posts.map((post) => (
        <div className="feed-post" key={post.id}>
          <PostCard post={post} />
        </div>
      ))}

      {isLoading && <Spinner />}

      {error && (
        <div className="feed-message" role="alert">
          <p className="feed-error">Couldn't load posts: {error}</p>
          <Button variant="secondary" onClick={() => setReloadKey((key) => key + 1)}>
            Try again
          </Button>
        </div>
      )}

      {!isLoading && !error && posts.length === 0 && (
        <div className="feed-message">
          <h2>No posts yet</h2>
          <p>Join a community or create the first post.</p>
        </div>
      )}

      <div ref={sentinelRef} />
    </PageLayout>
  );
}