import { Link } from 'react-router';
import { timeAgo } from '../../../utils/timeAgo.js';
import { linkDomain, safeHttpUrl } from '../../../utils/safeLink.js';
import { MarkdownBody } from '../MarkdownBody/MarkdownBody.jsx';
import { PostVote } from '../../VoteButtons/PostVote.jsx';
import './PostCard.css';

// One post's box. Used in two ways:
//   <PostCard post={post} />        in a list (Team 3's feeds): short body, title links to the post
//   <PostCard post={post} isFull /> on the post page: the whole body, title is not a link
// actions: extra buttons for the bottom row (e.g. Save).
// menu:    the ⋯ options menu in the top corner (Edit, Delete...), or null.
// editor:  shown INSTEAD of the body while the author edits it, or null.
//
// post = the shape the server sends (see postController.js toPostResponse).
export function PostCard({ post, isFull = false, actions = null, menu = null, editor = null }) {
  const postUrl = `/r/${post.community.name}/comments/${post.id}`;
  // Link posts: only ever a real http(s) address (see utils/safeLink.js), else nothing is shown.
  const outsideUrl = post.url ? safeHttpUrl(post.url) : null;
  // /api/posts/:id sends the real username. Lists that don't have it yet send only the id,
  // and an author whose account was deleted has neither.
  // A hidden author (deleted post or deleted account) has no id: show "[deleted]", without "u/".
  let authorName = '[deleted]';
  if (post.author.username) authorName = `u/${post.author.username}`;
  else if (post.author.id) authorName = `u/user_${post.author.id.slice(-4)}`;

  return (
    <article className={isFull ? 'post-card post-card-full' : 'post-card'}>
      <header className="post-card-meta">
        <Link to={`/r/${post.community.name}`} className="post-card-community">
          r/{post.community.name}
        </Link>
        <span aria-hidden="true">•</span>
        <span>Posted by {authorName}</span>
        <span aria-hidden="true">•</span>
        <time dateTime={post.createdAt}>{timeAgo(post.createdAt)}</time>
        {post.isEdited && <span className="post-card-edited">(edited)</span>}
        {menu && <div className="post-card-menu">{menu}</div>}
      </header>

      {isFull ? (
        <h1 className="post-card-title">{post.title}</h1>
      ) : (
        <h2 className="post-card-title">
          <Link to={postUrl}>{post.title}</Link>
        </h2>
      )}

      {/* Image posts. alt = the title, for screen readers. lazy = lists only download
          the images you scroll to. In a list the image is a link to the post. */}
      {post.imageUrl &&
        (isFull ? (
          <img className="post-card-image" src={post.imageUrl} alt={post.title} />
        ) : (
          <Link to={postUrl} className="post-card-image-link">
            <img className="post-card-image" src={post.imageUrl} alt={post.title} loading="lazy" />
          </Link>
        ))}

      {/* Link posts. A new tab, and rel=...:
          noopener   the other site can't control our tab
          noreferrer it isn't told which post you came from
          nofollow ugc  search engines: "posted by a user, not our recommendation" */}
      {outsideUrl && (
        <a
          className="post-card-link"
          href={outsideUrl}
          target="_blank"
          rel="noopener noreferrer nofollow ugc"
        >
          <span className="post-card-link-domain">{linkDomain(outsideUrl)}</span>
          <span className="post-card-link-url">{outsideUrl}</span>
          <span aria-hidden="true">↗</span>
        </a>
      )}

      {editor ?? (post.body && <MarkdownBody text={post.body} isShort={!isFull} />)}

      <footer className="post-card-footer">
        {/* A deleted or removed post can't be voted on, so it only shows its score. */}
        {post.isDeleted || post.isRemoved ? (
          <span className="post-card-stat">{post.score} points</span>
        ) : (
          <PostVote post={post} />
        )}
        <Link to={postUrl} className="post-card-stat">
          {post.commentCount} {post.commentCount === 1 ? 'comment' : 'comments'}
        </Link>
        {actions}
      </footer>
    </article>
  );
}
