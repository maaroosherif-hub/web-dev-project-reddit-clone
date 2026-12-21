import { useState } from 'react';
import { Link } from 'react-router';
import { timeAgo } from '../../../utils/timeAgo.js';
import { safeHttpUrl } from '../../../utils/safeLink.js';
import { MarkdownBody } from '../MarkdownBody/MarkdownBody.jsx';
import { PostVote } from '../../VoteButtons/PostVote.jsx';
import { Avatar } from '../../ui/Avatar/Avatar.jsx';
import { Icon } from '../../ui/Icon/Icon.jsx';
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

  // Share = copy the post's full address. "Copied" shows for 2 seconds.
  const [shareText, setShareText] = useState('Share');
  async function handleShare() {
    try {
      await navigator.clipboard.writeText(window.location.origin + postUrl);
      setShareText('Copied');
    } catch {
      setShareText('Copy failed'); // e.g. the browser blocked the clipboard
    }
    setTimeout(() => setShareText('Share'), 2000);
  }

  return (
    <article className={isFull ? 'post-card post-card-full' : 'post-card'}>
      {/* Like Reddit: community and time on top. The author only shows on the post page. */}
      <header className="post-card-meta">
        <Link to={`/r/${post.community.name}`} className="post-card-community">
          <Avatar src={post.community.iconUrl} name={post.community.name} size={24} />
          r/{post.community.name}
        </Link>
        <span aria-hidden="true">•</span>
        <time dateTime={post.createdAt}>{timeAgo(post.createdAt)}</time>
        {post.isEdited && <span className="post-card-edited">(edited)</span>}
        {menu && <div className="post-card-menu">{menu}</div>}
      </header>

      {isFull && <p className="post-card-author">{authorName}</p>}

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
          <span className="post-card-link-url">{outsideUrl}</span>
          <Icon name="link" size={16} />
        </a>
      )}

      {editor ?? (post.body && <MarkdownBody text={post.body} isShort={!isFull} />)}

      <footer className="post-card-footer">
        {/* A deleted or removed post can't be voted on, so it only shows its score. */}
        {post.isDeleted || post.isRemoved ? (
          <span className="post-card-pill">{post.score} points</span>
        ) : (
          <PostVote post={post} />
        )}
        <Link
          to={postUrl}
          className="post-card-pill"
          aria-label={`${post.commentCount} ${post.commentCount === 1 ? 'comment' : 'comments'}`}
        >
          <Icon name="comment" size={18} />
          {post.commentCount}
        </Link>
        <button type="button" className="post-card-pill" onClick={handleShare} aria-live="polite">
          <Icon name="share" size={18} />
          {shareText}
        </button>
        {actions}
      </footer>
    </article>
  );
}
