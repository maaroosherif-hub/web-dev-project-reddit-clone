// ============================================================================
// Fake comments "database" for working without a backend.
//
// This file pretends to be the Express server: it keeps comments in an array
// (instead of MongoDB), sorts them, and applies the same rules the real server
// will apply. api.js calls these functions while USE_MOCK = true.
// ============================================================================

const HOUR = 60 * 60 * 1000;
const hoursAgo = (h) => new Date(Date.now() - h * HOUR).toISOString();

const users = {
  baher: { id: 'u1', username: 'baher' },
  omar: { id: 'u2', username: 'omar' },
  taher: { id: 'u3', username: 'taher' },
  joe: { id: 'u4', username: 'joe' },
};

// Flat list with parentId, exactly the shape the real API will return.
let comments = [
  { id: 'c1', postId: 'p1', parentId: null, author: users.omar, body: 'This is a really clean way to explain recursion. The tree example finally made it click for me.', upvotes: 48, downvotes: 2, createdAt: hoursAgo(5) },
  { id: 'c2', postId: 'p1', parentId: 'c1', author: users.taher, body: 'Same. Drawing the call stack helped me too.', upvotes: 12, downvotes: 0, createdAt: hoursAgo(4) },
  { id: 'c3', postId: 'p1', parentId: 'c2', author: users.baher, body: 'Agreed, once you see each call waiting for the one below it, it makes sense.', upvotes: 5, downvotes: 0, createdAt: hoursAgo(3) },
  { id: 'c4', postId: 'p1', parentId: 'c3', author: users.joe, body: 'And the base case is just the bottom of the stack.', upvotes: 3, downvotes: 0, createdAt: hoursAgo(2.5) },
  { id: 'c5', postId: 'p1', parentId: 'c4', author: users.omar, body: 'Exactly. No base case means the stack never stops growing.', upvotes: 2, downvotes: 0, createdAt: hoursAgo(2) },
  { id: 'c6', postId: 'p1', parentId: 'c1', author: users.joe, body: 'Does this work for really deep threads though?', upvotes: 4, downvotes: 1, createdAt: hoursAgo(3.5) },
  { id: 'c7', postId: 'p1', parentId: null, author: users.taher, body: 'First!', upvotes: 2, downvotes: 0, createdAt: hoursAgo(6) },
  { id: 'c8', postId: 'p1', parentId: null, author: users.joe, body: '', upvotes: 9, downvotes: 3, createdAt: hoursAgo(4.5), isDeleted: true },
  { id: 'c9', postId: 'p1', parentId: 'c8', author: users.baher, body: 'Replying to a deleted comment still works, and this reply stays visible.', upvotes: 6, downvotes: 0, createdAt: hoursAgo(4) },
  { id: 'c10', postId: 'p1', parentId: null, author: users.omar, body: '', upvotes: 0, downvotes: 7, createdAt: hoursAgo(1), isRemoved: true },
  { id: 'c11', postId: 'p1', parentId: null, author: users.baher, body: 'Just posted this one, it has very few votes so Best puts it low and New puts it on top.', upvotes: 1, downvotes: 0, createdAt: hoursAgo(0.2) },
].map((c) => ({ isDeleted: false, isRemoved: false, isEdited: false, isFlagged: false, flagReason: '', ...c }));

// Pretend the network takes a moment, so loading states are visible.
const fakeDelay = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

// Copy of server/utils/wilson.js. In the real app only the SERVER sorts;
// this copy exists so the mock can behave like the server.
function wilsonScore(up, down, z = 1.96) {
  const n = up + down;
  if (n === 0) return 0;
  const p = up / n;
  const z2 = z * z;
  return (p + z2 / (2 * n) - z * Math.sqrt((p * (1 - p) + z2 / (4 * n)) / n)) / (1 + z2 / n);
}

const sorters = {
  best: (a, b) => wilsonScore(b.upvotes, b.downvotes) - wilsonScore(a.upvotes, a.downvotes),
  new: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
};

// Who voted what: "userId:commentId" → 1 or -1 (like the CommentVote collection).
const votes = new Map();
const voteKey = (user, commentId) => `${user.id}:${commentId}`;

// Return copies, never the stored objects, like a real server sending JSON.
// myVote is worked out for the person asking, like the real server does.
// The mock sends small threads whole, so nothing is ever waiting: moreReplies 0.
const copy = (c, currentUser = null) => ({
  ...c,
  myVote: currentUser ? votes.get(voteKey(currentUser, c.id)) ?? 0 : 0,
  moreReplies: 0,
});

function findOrThrow(commentId) {
  const comment = comments.find((c) => c.id === commentId);
  if (!comment) throw new Error('Comment not found');
  return comment;
}

// --------------------------- the "endpoints" ---------------------------

// GET /api/posts/:postId/comments?sort=best|new
export async function mockGetComments(postId, sort = 'best', currentUser = null) {
  await fakeDelay();
  if (postId === 'p-error') throw new Error('Could not load comments. Please try again.');
  return comments
    .filter((c) => c.postId === postId)
    .sort(sorters[sort] ?? sorters.best)
    .map((c) => copy(c, currentUser));
}

// POST /api/posts/:postId/comments   body: { body, parentId }
export async function mockCreateComment(postId, body, parentId, currentUser) {
  await fakeDelay(300);
  if (!currentUser) throw new Error('You must be logged in to comment');
  const text = body.trim();
  if (!text) throw new Error('Comment cannot be empty');
  if (text.length > 10000) throw new Error('Comment is too long (max 10000 characters)');
  if (parentId) {
    const parent = findOrThrow(parentId);
    if (parent.isDeleted || parent.isRemoved) throw new Error('You cannot reply to this comment');
  }

  const comment = {
    id: `c${Date.now()}`,
    postId,
    parentId: parentId ?? null,
    author: currentUser,
    body: text,
    upvotes: 1, // Reddit starts your own comment with your upvote
    downvotes: 0,
    isDeleted: false,
    isRemoved: false,
    isEdited: false,
    isFlagged: false,
    createdAt: new Date().toISOString(),
  };
  comments.push(comment);
  votes.set(voteKey(currentUser, comment.id), 1); // your own upvote is a real vote
  return copy(comment, currentUser);
}

// PUT /api/comments/:id   body: { body }
export async function mockUpdateComment(commentId, body, currentUser) {
  await fakeDelay(300);
  const comment = findOrThrow(commentId);
  if (comment.author.id !== currentUser?.id) throw new Error('You can only edit your own comments');
  if (comment.isDeleted || comment.isRemoved) throw new Error('This comment can no longer be edited');
  const text = body.trim();
  if (!text) throw new Error('Comment cannot be empty');
  comment.body = text;
  comment.isEdited = true;
  return copy(comment, currentUser);
}

// DELETE /api/comments/:id   (soft delete by the author)
export async function mockDeleteComment(commentId, currentUser) {
  await fakeDelay(300);
  const comment = findOrThrow(commentId);
  if (comment.author.id !== currentUser?.id) throw new Error('You can only delete your own comments');
  comment.isDeleted = true;
  comment.body = ''; // the text is really erased, not just hidden
  return copy(comment, currentUser);
}

// POST /api/comments/:id/remove   (moderator removal)
export async function mockRemoveComment(commentId, isModerator, currentUser) {
  await fakeDelay(300);
  if (!isModerator) throw new Error('Only moderators can remove comments');
  const comment = findOrThrow(commentId);
  comment.isRemoved = true;
  comment.body = '';
  return copy(comment, currentUser);
}

// POST /api/comments/:id/approve   (moderator clears the AI's flag)
// The mock has no AI, so nothing is ever flagged; this only mirrors the endpoint.
export async function mockApproveComment(commentId, isModerator, currentUser) {
  await fakeDelay(300);
  if (!isModerator) throw new Error('Only moderators can approve comments');
  const comment = findOrThrow(commentId);
  comment.isFlagged = false;
  comment.flagReason = '';
  return copy(comment, currentUser);
}

// GET /api/comments/:id/replies   (everything under one comment)
export async function mockGetReplies(commentId, sort = 'best', currentUser = null) {
  await fakeDelay();
  findOrThrow(commentId);
  const isUnder = (c) => {
    for (let p = c.parentId; p; p = comments.find((x) => x.id === p)?.parentId) {
      if (p === commentId) return true;
    }
    return false;
  };
  return comments
    .filter(isUnder)
    .sort(sorters[sort] ?? sorters.best)
    .map((c) => copy(c, currentUser));
}

// POST /api/comments/:id/vote   body: { value: 1 | 0 | -1 }
export async function mockVoteComment(commentId, value, currentUser) {
  await fakeDelay(200);
  if (!currentUser) throw new Error('You must be logged in to vote');
  if (![1, 0, -1].includes(value)) throw new Error('value must be 1, 0 or -1');
  const comment = findOrThrow(commentId);
  const key = voteKey(currentUser, commentId);
  const old = votes.get(key) ?? 0;
  comment.upvotes += Number(value === 1) - Number(old === 1);
  comment.downvotes += Number(value === -1) - Number(old === -1);
  if (value === 0) votes.delete(key);
  else votes.set(key, value);
  return copy(comment, currentUser);
}
