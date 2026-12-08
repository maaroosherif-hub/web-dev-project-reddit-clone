// ============================================================================
// buildCommentTree — turns the FLAT list of comments from the API into a TREE.
//
// The API sends every comment of a post in one array, each one pointing to its
// parent with `parentId` (null = top-level comment):
//
//   [ {id:"c1", parentId:null}, {id:"c2", parentId:"c1"}, {id:"c3", parentId:"c2"} ]
//
// The UI needs them nested, so CommentTree can render replies inside replies:
//
//   c1
//   └── c2
//       └── c3
//
// How: two passes over the list with a Map (id → comment).
//   Pass 1: put every comment in the Map, with an empty `replies` array.
//   Pass 2: for each comment, find its parent in the Map and push it into the
//           parent's `replies`. No parent → it is a top-level comment.
//
// Each pass visits every comment once, and a Map lookup is instant, so the
// whole thing is O(n). The naive way (for every comment, search the whole list
// for its children) is O(n²) and gets slow on big threads.
//
// The order of the input is kept: if the server sorted by Best or New,
// siblings stay in that order inside each `replies` array.
// ============================================================================

export function buildCommentTree(comments) {
  const commentsById = new Map();

  // Pass 1: copy each comment (so we never change the original API data)
  // and give it an empty replies array.
  for (const comment of comments) {
    commentsById.set(comment.id, { ...comment, replies: [] });
  }

  const topLevel = [];

  // Pass 2: attach every comment to its parent.
  for (const comment of comments) {
    const node = commentsById.get(comment.id);
    const parent = comment.parentId ? commentsById.get(comment.parentId) : null;

    if (parent) {
      parent.replies.push(node);
    } else {
      // parentId is null (a real top-level comment), OR the parent is not in
      // the list (e.g. not loaded yet). Showing it at the top is better than
      // losing it.
      topLevel.push(node);
    }
  }

  return topLevel;
}
