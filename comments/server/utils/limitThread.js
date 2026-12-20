// ============================================================================
// limitThread: decides which comments of a big thread are sent at first,
// like Reddit, which shows only the first replies and adds "N more replies".
//
// Two limits:
//   REPLY_LIMIT  only the first 5 replies of each comment (in Best/New order)
//   MAX_DEPTH    only 5 levels (depth 0 to 4); deeper replies wait behind a link
//
// Everything that is cut is COUNTED, and the count is stored on the comment
// where the cut happened (moreReplies). The UI shows "3 more replies" there,
// and loading them is one request: GET /api/comments/:id/replies.
//
// Test it with:  npm run test:thread
// ============================================================================

export const REPLY_LIMIT = 5;
export const MAX_DEPTH = 5;

// How many comments are under each comment, at every depth.
// Uses the materialized path: "c1/c2/" means c1 and c2 are ancestors, so the
// comment counts once for c1 and once for c2. One pass, no recursion needed.
export function countDescendants(comments) {
  const counts = new Map();
  for (const c of comments) {
    for (const ancestorId of c.path.split('/').filter(Boolean)) {
      counts.set(ancestorId, (counts.get(ancestorId) ?? 0) + 1);
    }
  }
  return counts;
}

// comments: ALL comments of the post, already sorted (Best or New).
// Returns { visible, moreReplies }:
//   visible      the comments to send, parents before their replies
//   moreReplies  Map: comment id → how many comments are hidden right under it
export function limitThread(comments, { replyLimit = REPLY_LIMIT, maxDepth = MAX_DEPTH } = {}) {
  // Group the replies of each comment, keeping the sorted order.
  const childrenOf = new Map(); // parent id ('root' for top level) → [comments]
  for (const c of comments) {
    const key = c.parentId ? c.parentId.toString() : 'root';
    if (!childrenOf.has(key)) childrenOf.set(key, []);
    childrenOf.get(key).push(c);
  }

  const descendants = countDescendants(comments);
  const subtreeSize = (c) => 1 + (descendants.get(c.id) ?? 0); // the comment + everything under it

  const visible = [];
  const moreReplies = new Map();

  // Walk down the tree. Each reply is either shown (and we go deeper)
  // or hidden (and its whole branch is added to the parent's count).
  function walk(comment, depth) {
    visible.push(comment);
    const replies = childrenOf.get(comment.id) ?? [];
    replies.forEach((reply, index) => {
      const tooDeep = depth + 1 >= maxDepth;
      if (index < replyLimit && !tooDeep) {
        walk(reply, depth + 1);
      } else {
        moreReplies.set(comment.id, (moreReplies.get(comment.id) ?? 0) + subtreeSize(reply));
      }
    });
  }

  // Top-level comments are all shown; only replies are limited.
  for (const top of childrenOf.get('root') ?? []) walk(top, 0);

  return { visible, moreReplies };
}
