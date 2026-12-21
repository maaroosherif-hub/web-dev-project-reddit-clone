import { Link } from 'react-router';
import { timeAgo } from '../../utils/timeAgo.js';
import './ProfileCommentCard.css';

// One comment in a profile's Comments tab (and in Overview):
// which post it was on, when, the text and its score.
// comment = { id, body, score, isEdited, createdAt, post: { id, title, communityName } }
export function ProfileCommentCard({ comment, username }) {
  const { post } = comment;
  const postUrl = `/r/${post.communityName}/comments/${post.id}`;

  return (
    <article className="profile-comment-card">
      <p className="profile-comment-card-context">
        <Link to={`/r/${post.communityName}`} className="profile-comment-card-community">
          r/{post.communityName}
        </Link>
        <span aria-hidden="true">•</span>
        <Link to={postUrl} className="profile-comment-card-post">
          {post.title}
        </Link>
      </p>

      <p className="profile-comment-card-meta">
        u/{username} commented <time dateTime={comment.createdAt}>{timeAgo(comment.createdAt)}</time>
        {comment.isEdited && ' (edited)'}
      </p>

      <p className="profile-comment-card-body">{comment.body}</p>

      <p className="profile-comment-card-score">
        {comment.score} {comment.score === 1 || comment.score === -1 ? 'point' : 'points'}
      </p>
    </article>
  );
}
