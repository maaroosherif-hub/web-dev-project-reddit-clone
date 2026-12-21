import { useState } from 'react';
import { CommentForm } from './CommentForm.jsx';
import { CommentTree } from './CommentTree.jsx';
import { timeAgo } from '../../utils/timeAgo.js';
import { nextVote } from '../../utils/applyVote.js';

// Total number of replies under a comment, at every depth (for "3 replies hidden"),
// counting the loaded ones AND the ones still waiting behind "N more replies".
function countReplies(comment) {
  const loaded = comment.replies.reduce((total, reply) => total + 1 + countReplies(reply), 0);
  return loaded + (comment.moreReplies ?? 0);
}

// One comment: header, body, action buttons, and its replies.
// Each comment keeps its OWN small UI state (collapsed? replying? editing?),
// so opening a reply box on one comment doesn't affect any other comment.
export function CommentItem({ comment, depth, viewer, actions }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isReplying, setIsReplying] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [actionError, setActionError] = useState('');
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const isGone = comment.isDeleted || comment.isRemoved;
  // Both sides must exist: a logged-out viewer and a comment with no author
  // would otherwise match (undefined === undefined).
  const isOwn = Boolean(viewer.currentUser && comment.author) && viewer.currentUser.id === comment.author.id;
  const score = comment.upvotes - comment.downvotes;
  const myVote = comment.myVote ?? 0; // 1 = I upvoted, -1 = I downvoted, 0 = no vote

  // What to show as the author and the text, depending on the comment's state.
  // The server sends author: null for deleted comments (and if the account is gone).
  // username is null until Team 2's User model exists: show a short form of the id.
  const authorName =
    comment.isDeleted || !comment.author ? '[deleted]' : comment.author.username ?? `user-${comment.author.id.slice(-6)}`;
  let bodyText = comment.body;
  if (comment.isRemoved) bodyText = '[removed]';
  else if (comment.isDeleted) bodyText = '[deleted]';

  // Who can do what. The server checks these again: hiding a button is only
  // for a nicer UI, it is NOT the security.
  // Reply and the vote arrows show for guests too: clicking them opens the Log In
  // popup (viewer.requireLogin). On a closed post (deleted/removed) there is no
  // Reply or Edit, because the server refuses new and edited comments there.
  const canReply = !isGone && !viewer.isClosed;
  const canEdit = isOwn && !isGone && !viewer.isClosed;
  const canDelete = isOwn && !isGone;
  const canRemove = viewer.isModerator && !comment.isRemoved;
  // The server only sends isFlagged: true to moderators, so this is false for everyone else.
  const isFlagged = comment.isFlagged && !isGone;

  // "N more replies" clicked: ask the section to load them.
  async function loadMore() {
    setActionError('');
    setIsLoadingMore(true);
    try {
      await actions.onLoadMore(comment.id);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setIsLoadingMore(false); // runs on success AND on error
    }
  }

  // ▲ or ▼ clicked: work out the new vote (click the same arrow again = take it back).
  async function vote(clicked) {
    setActionError('');
    try {
      await actions.onVote(comment.id, nextVote(myVote, clicked));
    } catch (err) {
      setActionError(err.message);
    }
  }

  // Approve = "the AI was wrong". No confirm: it changes nothing anyone else sees.
  async function runApprove() {
    setActionError('');
    try {
      await actions.onApprove(comment.id);
    } catch (err) {
      setActionError(err.message);
    }
  }

  // Runs a delete/remove action and shows its error under this comment if it fails.
  async function runAction(action, confirmText) {
    if (!window.confirm(confirmText)) return;
    setActionError('');
    try {
      await action(comment.id);
    } catch (err) {
      setActionError(err.message);
    }
  }

  // ---------- Collapsed: just one line that expands again ----------
  if (isCollapsed) {
    const hidden = countReplies(comment);
    return (
      <div className="comment comment--collapsed">
        <button
          type="button"
          className="comment-expand"
          onClick={() => setIsCollapsed(false)}
          aria-label={`Expand comment by ${authorName}`}
        >
          +
        </button>
        <span className="comment-author">{authorName}</span>
        <span className="comment-meta">· {timeAgo(comment.createdAt)}</span>
        {hidden > 0 && (
          <span className="comment-meta">
            · {hidden} {hidden === 1 ? 'reply' : 'replies'} hidden
          </span>
        )}
      </div>
    );
  }

  // ---------- Expanded ----------
  return (
    <div className="comment">
      <div className="comment-gutter">
        <div className={`comment-avatar${isGone ? ' comment-avatar--gone' : ''}`} aria-hidden="true">
          {isGone || !comment.author ? '' : authorName[0].toUpperCase()}
        </div>
        {/* The thread line: clicking it collapses this comment and its replies, like on Reddit. */}
        <button
          type="button"
          className="comment-thread-line"
          onClick={() => setIsCollapsed(true)}
          aria-label={`Collapse comment by ${authorName}`}
        />
      </div>

      <div className="comment-main">
        <header className="comment-header">
          <span className={`comment-author${isOwn && !isGone ? ' comment-author--own' : ''}`}>{authorName}</span>
          <span className="comment-meta">· {timeAgo(comment.createdAt)}</span>
          {comment.isEdited && !isGone && <span className="comment-meta">· edited</span>}
          {isFlagged && (
            <span className="comment-flag" title="Flagged by the AI moderator for review">
              🚩 Flagged
            </span>
          )}
        </header>

        {/* Moderators only: why the AI flagged it (like Reddit's mod queue "reports"). */}
        {isFlagged && comment.flagReason && <p className="comment-flag-reason">AI: {comment.flagReason}</p>}

        {isEditing ? (
          <CommentForm
            initialValue={comment.body}
            submitLabel="Save"
            autoFocus
            onCancel={() => setIsEditing(false)}
            onSubmit={async (body) => {
              await actions.onEdit(comment.id, body);
              setIsEditing(false);
            }}
          />
        ) : (
          <p className={`comment-body${isGone ? ' comment-body--gone' : ''}`}>{bodyText}</p>
        )}

        <div className="comment-actions">
          {/* Votes, like Reddit: the arrow you chose and the score turn orange (up) or blue (down).
              aria-pressed tells screen readers which arrow is "on". */}
          <span className={`comment-score${myVote === 1 ? ' comment-score--up' : ''}${myVote === -1 ? ' comment-score--down' : ''}`}>
            <button
              type="button"
              className="comment-icon-button comment-vote-up"
              aria-label="Upvote"
              aria-pressed={myVote === 1}
              title="Upvote"
              onClick={() => viewer.requireLogin(() => vote(1))}
            >
              ▲
            </button>
            <span>{score}</span>
            <button
              type="button"
              className="comment-icon-button comment-vote-down"
              aria-label="Downvote"
              aria-pressed={myVote === -1}
              title="Downvote"
              onClick={() => viewer.requireLogin(() => vote(-1))}
            >
              ▼
            </button>
          </span>
          {canReply && (
            <button type="button" className="comment-action" onClick={() => viewer.requireLogin(() => setIsReplying(true))}>
              Reply
            </button>
          )}
          {canEdit && !isEditing && (
            <button type="button" className="comment-action" onClick={() => setIsEditing(true)}>
              Edit
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              className="comment-action"
              onClick={() => runAction(actions.onDelete, 'Delete this comment? Replies will stay.')}
            >
              Delete
            </button>
          )}
          {isFlagged && viewer.isModerator && (
            <button type="button" className="comment-action comment-action--mod" onClick={() => runApprove()}>
              Approve
            </button>
          )}
          {canRemove && (
            <button
              type="button"
              className="comment-action comment-action--mod"
              onClick={() => runAction(actions.onRemove, 'Remove this comment as moderator?')}
            >
              Remove
            </button>
          )}
        </div>
        {actionError && <p className="comment-form-error" role="alert">{actionError}</p>}

        {isReplying && (
          <CommentForm
            submitLabel="Reply"
            placeholder={`Reply to ${authorName}`}
            autoFocus
            onCancel={() => setIsReplying(false)}
            onSubmit={async (body) => {
              await actions.onReply(body, comment.id);
              setIsReplying(false);
            }}
          />
        )}

        {/* Recursion: this comment's replies are another CommentTree, one level deeper. */}
        {comment.replies.length > 0 && (
          <CommentTree comments={comment.replies} depth={depth + 1} viewer={viewer} actions={actions} />
        )}

        {/* Like Reddit: the replies that were not sent yet wait behind one link. */}
        {comment.moreReplies > 0 && (
          <button type="button" className="comment-more" onClick={loadMore} disabled={isLoadingMore}>
            {isLoadingMore
              ? 'Loading…'
              : `${comment.moreReplies} more ${comment.moreReplies === 1 ? 'reply' : 'replies'}`}
          </button>
        )}
      </div>
    </div>
  );
}
