import { useEffect, useRef, useState } from 'react';
import { getFeed, votePost } from '../../api/api.js';
import { useRequireLogin } from '../../context/authContext.js';
import { PageLayout } from '../../components/PageLayout/PageLayout.jsx';
import { PostCard } from '../../components/posts/PostCard/PostCard.jsx';
import { SortTabs } from '../../components/SortTabs/SortTabs.jsx';
import { VoteButtons } from '../../components/VoteButtons/VoteButtons.jsx';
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
  const [voteError, setVoteError] = useState('');
  const requireLogin = useRequireLogin(); // logged out → opens the Log In popup instead
  const [reloadKey, setReloadKey] = useState(0); // bump it to load again ("Try again")

  const sentinelRef = useRef(null); // an empty div at the bottom of the list
  const latestVote = useRef({}); // postId -> number of the newest vote request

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

  function updatePost(id, changes) {
    setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, ...changes } : p)));
  }

  // Click on an arrow: update the screen at once, then tell the server.
  function handleVote(post, clicked) {
    const oldVote = post.userVote ?? 0;
    const oldScore = post.score;
    const newVote = oldVote === clicked ? 0 : clicked; // clicking your own vote takes it back

    // Only the newest request of this post may change the screen.
    const requestNumber = (latestVote.current[post.id] || 0) + 1;
    latestVote.current[post.id] = requestNumber;
    setVoteError('');

    // 1. instant guess
    updatePost(post.id, {
      score: oldScore + (newVote - oldVote),
      userVote: newVote === 0 ? null : newVote,
    });

    // 2. server answer replaces the guess, or we roll back
    votePost(post.id, newVote)
      .then((result) => {
        if (latestVote.current[post.id] === requestNumber) {
          updatePost(post.id, { score: result.score, userVote: result.userVote });
        }
      })
      .catch((err) => {
        if (latestVote.current[post.id] === requestNumber) {
          updatePost(post.id, { score: oldScore, userVote: oldVote === 0 ? null : oldVote });
          setVoteError(err.message);
        }
      });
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
            <option value="all">All time</option>
          </select>
        )}
      </div>

      {voteError && (
        <p className="feed-error" role="alert">
          Couldn't save your vote: {voteError}
        </p>
      )}

      {posts.map((post) => (
        <div className="feed-post" key={post.id}>
          <VoteButtons
            score={post.score}
            userVote={post.userVote}
            onVote={(value) => requireLogin(() => handleVote(post, value))}
          />
          <div className="feed-post-card">
            <PostCard post={post} />
          </div>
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