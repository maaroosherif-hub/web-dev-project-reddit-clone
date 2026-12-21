import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getUserPosts, getUserComments } from '../../api/api.js';
import { PostCard } from '../posts/PostCard/PostCard.jsx';
import { ProfileCommentCard } from '../ProfileCommentCard/ProfileCommentCard.jsx';
import { Button } from '../ui/Button/Button.jsx';
import { Spinner } from '../ui/Spinner/Spinner.jsx';
import './ProfileOverview.css';

// The Overview tab: posts AND comments mixed in one timeline, newest first.
//
// It loads page 1 of each list (10 posts + 10 comments) at the same time.
// If a list has more, its 11th item could be newer than things from the other
// list, so we only show items down to the date where BOTH lists are complete
// (the "cutoff"). The rest is one click away in the Posts or Comments tab.
export function ProfileOverview({ username }) {
  const [items, setItems] = useState([]);
  const [hasMorePosts, setHasMorePosts] = useState(false);
  const [hasMoreComments, setHasMoreComments] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;

    async function load() {
      setIsLoading(true);
      setError('');
      try {
        // Promise.all sends both requests at once and waits for both.
        const [postData, commentData] = await Promise.all([
          getUserPosts(username, 1),
          getUserComments(username, 1),
        ]);
        if (ignore) return;

        // One list with a "kind" on each item, newest first.
        const all = [
          ...postData.posts.map((post) => ({ kind: 'post', key: `p-${post.id}`, date: post.createdAt, post })),
          ...commentData.comments.map((comment) => ({
            kind: 'comment',
            key: `c-${comment.id}`,
            date: comment.createdAt,
            comment,
          })),
        ].sort((a, b) => new Date(b.date) - new Date(a.date));

        // The oldest date we can trust: the last item of each list that has more pages.
        const cutoffs = [];
        if (postData.hasMore && postData.posts.length) cutoffs.push(new Date(postData.posts.at(-1).createdAt));
        if (commentData.hasMore && commentData.comments.length) {
          cutoffs.push(new Date(commentData.comments.at(-1).createdAt));
        }
        const cutoff = cutoffs.length ? Math.max(...cutoffs) : null;

        setItems(cutoff ? all.filter((item) => new Date(item.date) >= cutoff) : all);
        setHasMorePosts(postData.hasMore);
        setHasMoreComments(commentData.hasMore);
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
  }, [username, reloadKey]);

  if (isLoading) return <Spinner />;

  if (error) {
    return (
      <div className="profile-overview-message" role="alert">
        <p className="profile-overview-error">Couldn't load activity: {error}</p>
        <Button variant="secondary" onClick={() => setReloadKey((key) => key + 1)}>
          Try again
        </Button>
      </div>
    );
  }

  if (items.length === 0) {
    return <p className="profile-overview-message">u/{username} hasn't posted or commented yet.</p>;
  }

  return (
    <section className="profile-overview" aria-label={`Activity of u/${username}`}>
      {items.map((item) =>
        item.kind === 'post' ? (
          <PostCard key={item.key} post={item.post} />
        ) : (
          <ProfileCommentCard key={item.key} comment={item.comment} username={username} />
        ),
      )}

      {(hasMorePosts || hasMoreComments) && (
        <p className="profile-overview-more">
          {hasMorePosts && <Link to={`/u/${username}?tab=posts`}>See all posts</Link>}
          {hasMoreComments && <Link to={`/u/${username}?tab=comments`}>See all comments</Link>}
        </p>
      )}
    </section>
  );
}
