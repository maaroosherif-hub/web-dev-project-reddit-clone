import { useEffect, useMemo, useState } from 'react';
import {
  getComments,
  getReplies,
  createComment,
  updateComment,
  deleteComment,
  removeComment,
  approveComment,
  voteComment,
} from '../../api/api.js';
import { useRequireLogin } from '../../context/authContext.js';
import { buildCommentTree } from '../../utils/buildCommentTree.js';
import { applyVote } from '../../utils/applyVote.js';
import { mergeReplies, countAllComments } from '../../utils/mergeReplies.js';
import { CommentForm } from './CommentForm.jsx';
import { CommentTree } from './CommentTree.jsx';
import './Comments.css';

// The whole comments area under a post. This is the ONLY comments component
// that fetches data; everything below it just displays what it's given.
//
// It keeps the comments as the FLAT list from the API, and builds the tree
// from it on every change. Updating a flat list is easy (find by id, replace);
// updating a nested tree would mean searching through every level.
//
// Props:
//   postId       which post's comments to show
//   currentUser  { id, username } or null when logged out
//   isModerator  true if the viewer moderates this post's community
//   isClosed     true for a deleted or removed post: comments stay readable,
//                but there is no comment box, Reply or Edit (the server refuses them)
export function CommentSection({ postId, currentUser, isModerator = false, isClosed = false }) {
  // Team 2's helper: logged in → runs the action; logged out → opens the Log In popup.
  const requireLogin = useRequireLogin();
  const [comments, setComments] = useState([]);
  const [sort, setSort] = useState('best');
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0); // bump it to load again ("Try again")

  // Load (again) whenever the post, the sort order or reloadKey changes.
  useEffect(() => {
    let ignore = false; // set to true if postId/sort changes before the answer arrives

    async function load() {
      setStatus('loading');
      try {
        const data = await getComments(postId, sort);
        if (!ignore) {
          setComments(data);
          setStatus('ready');
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message);
          setStatus('error');
        }
      }
    }

    load();
    return () => {
      ignore = true; // cleanup: an old, slow request must not overwrite newer data
    };
  }, [postId, sort, reloadKey]);

  // Rebuild the tree only when the flat list changes, not on every render.
  const tree = useMemo(() => buildCommentTree(comments), [comments]);

  // Replace one comment in the flat list with the updated version from the server.
  function replaceComment(updated) {
    setComments((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  }

  // These functions change the data. They're passed down to every CommentItem.
  // If the API call throws, the error goes back to the form or button that called it.
  const actions = {
    onReply: async (body, parentId) => {
      const created = await createComment(postId, body, parentId);
      // Put it FIRST so you see your own comment right away (Reddit does the same).
      // Even for a reply, buildCommentTree still finds its parent: it does two passes.
      setComments((prev) => [created, ...prev]);
    },
    onEdit: async (commentId, body) => replaceComment(await updateComment(commentId, body)),
    onDelete: async (commentId) => replaceComment(await deleteComment(commentId)),
    onRemove: async (commentId) => replaceComment(await removeComment(commentId)),
    onApprove: async (commentId) => replaceComment(await approveComment(commentId)),
    // Optimistic update: show the new vote AT ONCE (votes must feel instant, like
    // on Reddit), then replace it with the server's answer. If the server
    // refuses, put the old version back and let the error show.
    onVote: async (commentId, value) => {
      const before = comments.find((c) => c.id === commentId);
      replaceComment(applyVote(before, value));
      try {
        replaceComment(await voteComment(commentId, value));
      } catch (err) {
        replaceComment(before);
        throw err;
      }
    },
    // "N more replies": load everything under that comment and merge it in.
    onLoadMore: async (commentId) => {
      const replies = await getReplies(commentId, sort);
      setComments((prev) => mergeReplies(prev, replies, commentId));
    },
  };

  const viewer = { currentUser, isModerator, isClosed, requireLogin };
  const total = countAllComments(comments); // includes replies not loaded yet

  return (
    <section className="comment-section" aria-label="Comments">
      {isClosed ? (
        <p className="comment-closed-note">This post no longer accepts new comments.</p>
      ) : currentUser ? (
        <CommentForm placeholder="Join the conversation" onSubmit={(body) => actions.onReply(body, null)} />
      ) : (
        // Logged out, Reddit still shows the box; clicking it opens the Log In popup.
        <button type="button" className="comment-login-box" onClick={() => requireLogin(() => {})}>
          Join the conversation
        </button>
      )}

      <div className="comment-toolbar">
        <label className="comment-sort">
          Sort by:
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="best">Best</option>
            <option value="new">New</option>
          </select>
        </label>
        {status === 'ready' && (
          <span className="comment-count">
            {total} {total === 1 ? 'comment' : 'comments'}
          </span>
        )}
      </div>

      {status === 'loading' && (
        <div className="comment-state" role="status">
          <span className="comment-spinner" aria-hidden="true" /> Loading comments…
        </div>
      )}

      {status === 'error' && (
        <div className="comment-state comment-state--error" role="alert">
          <p>{error}</p>
          <button type="button" className="comment-button comment-button--ghost" onClick={() => setReloadKey((k) => k + 1)}>
            Try again
          </button>
        </div>
      )}

      {status === 'ready' && comments.length === 0 && (
        <div className="comment-state">
          <p className="comment-state-title">No comments yet</p>
          <p>Be the first to share what you think!</p>
        </div>
      )}

      {status === 'ready' && comments.length > 0 && <CommentTree comments={tree} viewer={viewer} actions={actions} />}
    </section>
  );
}
