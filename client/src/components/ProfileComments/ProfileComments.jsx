import { getUserComments } from '../../api/api.js';
import { usePagedList } from '../../utils/usePagedList.js';
import { ProfileCommentCard } from '../ProfileCommentCard/ProfileCommentCard.jsx';
import { Button } from '../ui/Button/Button.jsx';
import { Spinner } from '../ui/Spinner/Spinner.jsx';
import './ProfileComments.css';

// The Comments tab of a profile: the user's comments, newest first, 10 at a time.
export function ProfileComments({ username }) {
  const { items, isLoading, error, hasMore, loadMore, retry } = usePagedList(async (page) => {
    const data = await getUserComments(username, page);
    return { items: data.comments, hasMore: data.hasMore };
  });

  return (
    <section className="profile-comments" aria-label={`Comments by u/${username}`}>
      {items.map((comment) => (
        <ProfileCommentCard key={comment.id} comment={comment} username={username} />
      ))}

      {isLoading && <Spinner />}

      {error && (
        <div className="profile-comments-message" role="alert">
          <p className="profile-comments-error">Couldn't load comments: {error}</p>
          <Button variant="secondary" onClick={retry}>
            Try again
          </Button>
        </div>
      )}

      {!isLoading && !error && items.length === 0 && (
        <p className="profile-comments-message">u/{username} hasn't commented yet.</p>
      )}

      {!isLoading && !error && hasMore && (
        <Button variant="secondary" onClick={loadMore}>
          Load more
        </Button>
      )}
    </section>
  );
}
