// "N more replies" was clicked and the server sent EVERYTHING under that
// comment. This puts those replies into the flat list we already have.
//
//   - a reply we already show  → replaced by the fresh copy from the server
//   - a reply we didn't have   → added at the END of the list
//   - the clicked comment      → moreReplies becomes 0 (nothing left to load)
//
// Why adding at the end is right: buildCommentTree keeps the list's order
// among siblings. The replies we already show are the top-ranked ones, so the
// newly loaded (lower-ranked) ones belong after them.
export function mergeReplies(comments, replies, parentId) {
  const fresh = new Map(replies.map((r) => [r.id, r]));
  const known = new Set(comments.map((c) => c.id));

  const updated = comments.map((c) => {
    if (c.id === parentId) return { ...c, moreReplies: 0 };
    return fresh.get(c.id) ?? c;
  });
  return [...updated, ...replies.filter((r) => !known.has(r.id))];
}

// Total comments in the thread = the ones we have + the ones still waiting to load.
export function countAllComments(comments) {
  return comments.reduce((total, c) => total + 1 + (c.moreReplies ?? 0), 0);
}
