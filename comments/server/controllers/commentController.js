// ============================================================================
// Comment controller: the code that runs for each comments endpoint.
//
// Every function follows the same steps:
//   1. read the input (URL params, query, body)
//   2. validate it            → 400 if it's wrong
//   3. load what it needs     → 404 if it doesn't exist
//   4. check permissions      → 403 if you're not allowed
//   5. change the database and send back the result
//
// Errors are THROWN (throw new HttpError(...)). Express 5 passes them to
// middleware/errorHandler.js, which sends { message } with the status code.
// ============================================================================
import mongoose from 'mongoose';
import Comment from '../models/Comment.js';
import CommentVote from '../models/CommentVote.js';
import { wilsonScore } from '../utils/wilson.js';
import { limitThread } from '../utils/limitThread.js';
import { isModeratorOfPost } from '../utils/permissions.js';
import { HttpError } from '../utils/httpError.js';
import { moderateInBackground } from '../utils/moderation.js';

const MAX_LENGTH = 10000;

// Other teams' model, looked up by name (see utils/permissions.js).
const Post = () => mongoose.model('Post');

// ---------------------------------------------------------------- helpers

// Turns a comment from the database into what the frontend gets.
// Same shape as the mock in client/src/api/mock/commentsMock.js.
// myVote      = how the person ASKING voted: 1, -1, or 0 (no vote / logged out).
// moreReplies = how many comments under this one were not sent yet ("N more replies").
// isMod       = the person asking moderates this community. Only moderators see
//               the AI's flag and its reason; everyone else always gets isFlagged: false.
function toCommentJSON(comment, { myVote = 0, moreReplies = 0, isMod = false } = {}) {
  const author = comment.author; // populated: { _id, username }, or null if the user no longer exists
  return {
    id: comment.id,
    postId: comment.postId.toString(),
    parentId: comment.parentId ? comment.parentId.toString() : null,
    depth: comment.path.split('/').length - 1, // "a/b/" → 2 ancestors → depth 2
    // A deleted comment hides WHO wrote it, not just what they wrote.
    author: comment.isDeleted || !author ? null : { id: author.id, username: author.username },
    body: comment.body,
    upvotes: comment.upvotes,
    downvotes: comment.downvotes,
    myVote,
    moreReplies,
    isDeleted: comment.isDeleted,
    isRemoved: comment.isRemoved,
    isEdited: comment.isEdited,
    isFlagged: isMod && comment.isFlagged,
    flagReason: isMod ? comment.flagReason : '',
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
  };
}

// Checks the comment text and returns it trimmed. The model checks again,
// but checking here gives clearer messages.
function readBody(body) {
  if (typeof body !== 'string' || body.trim() === '') {
    throw new HttpError(400, 'Comment cannot be empty');
  }
  const text = body.trim();
  if (text.length > MAX_LENGTH) {
    throw new HttpError(400, `Comment is too long (max ${MAX_LENGTH} characters)`);
  }
  return text;
}

// Loads one comment with its author's username, or throws 404.
async function findCommentOr404(commentId) {
  const comment = await Comment.findById(commentId).populate('author', 'username');
  if (!comment) throw new HttpError(404, 'Comment not found');
  return comment;
}

async function findPostOr404(postId) {
  const post = await Post().exists({ _id: postId });
  if (!post) throw new HttpError(404, 'Post not found');
}

// Only the person who wrote a comment may edit or delete it.
function assertOwner(comment, user, verb) {
  // comment.author is populated, so compare its _id. equals() compares ObjectIds correctly.
  if (!comment.author || !comment.author._id.equals(user.id)) {
    throw new HttpError(403, `You can only ${verb} your own comments`);
  }
}

// How this user voted on one comment: 1, -1, or 0.
async function findMyVote(user, commentId) {
  if (!user) return 0;
  const vote = await CommentVote.findOne({ user: user.id, comment: commentId });
  return vote ? vote.value : 0;
}

// The logged-in user's votes on a list of comments, as a Map: comment id → 1 or -1.
// ONE query for the whole list, so each arrow can be coloured.
async function findMyVotes(user, comments) {
  if (!user) return new Map();
  const votes = await CommentVote.find({ user: user.id, comment: { $in: comments.map((c) => c._id) } });
  return new Map(votes.map((v) => [v.comment.toString(), v.value]));
}

// Does the logged-in user moderate this post's community? (false when logged out)
async function viewerIsMod(req, postId) {
  return req.user ? isModeratorOfPost(req.user.id, postId) : false;
}

// Moderator-only actions: throws 403 for everyone else.
async function assertModerator(req, comment, verb) {
  if (!(await isModeratorOfPost(req.user.id, comment.postId))) {
    throw new HttpError(403, `Only moderators can ${verb} comments`);
  }
}

function readSort(query) {
  const sort = query.sort ?? 'best';
  if (!SORTS[sort]) throw new HttpError(400, 'sort must be "best" or "new"');
  return sort;
}

// How the two counters change when a vote goes from `before` to `after`.
// Each of before/after is 1, -1 or 0. Examples:
//   0 → 1   : { upvotes: +1, downvotes:  0 }   new upvote
//   1 → 0   : { upvotes: -1, downvotes:  0 }   upvote taken back
//   1 → -1  : { upvotes: -1, downvotes: +1 }   switched sides
export function voteDelta(before, after) {
  return {
    upvotes: Number(after === 1) - Number(before === 1),
    downvotes: Number(after === -1) - Number(before === -1),
  };
}

// How each sort order compares two comments. Ties go to the newer comment.
const newestFirst = (a, b) => b.createdAt - a.createdAt;
const SORTS = {
  best: (a, b) => wilsonScore(b.upvotes, b.downvotes) - wilsonScore(a.upvotes, a.downvotes) || newestFirst(a, b),
  new: newestFirst,
};

// ---------------------------------------------------------------- endpoints

// GET /api/posts/:postId/comments?sort=best|new
// Anyone can read. Returns the FLAT list; the frontend builds the tree.
export async function getComments(req, res) {
  const { postId } = req.params;
  const sort = readSort(req.query);

  await findPostOr404(postId);

  // One query for the whole thread. The { postId, path } index makes it fast.
  const comments = await Comment.find({ postId }).populate('author', 'username');

  // Sorting the flat list sorts every level of the tree, because
  // buildCommentTree keeps the order it receives.
  comments.sort(SORTS[sort]);

  // Like Reddit, a big thread is not sent whole: only the first replies of
  // each comment and the first levels. What is cut is counted in moreReplies.
  const { visible, moreReplies } = limitThread(comments);

  const myVotes = await findMyVotes(req.user, visible);
  const isMod = await viewerIsMod(req, postId);
  res.json(
    visible.map((c) =>
      toCommentJSON(c, { myVote: myVotes.get(c.id) ?? 0, moreReplies: moreReplies.get(c.id) ?? 0, isMod })
    )
  );
}

// GET /api/comments/:id/replies?sort=best|new
// Anyone can read. "N more replies" was clicked: send EVERYTHING under this
// comment, at every depth. The materialized path makes this one query:
// the replies of comment X are exactly the comments whose path starts with
// X's path + X's id + "/". A regex that starts with ^ can use the
// { postId, path } index, so MongoDB doesn't scan the whole collection.
export async function getReplies(req, res) {
  const sort = readSort(req.query);
  const parent = await findCommentOr404(req.params.id);

  const prefix = `${parent.path}${parent.id}/`; // only hex ids and "/", nothing to escape
  const replies = await Comment.find({ postId: parent.postId, path: { $regex: `^${prefix}` } }).populate(
    'author',
    'username'
  );
  replies.sort(SORTS[sort]);

  const myVotes = await findMyVotes(req.user, replies);
  const isMod = await viewerIsMod(req, parent.postId);
  res.json(replies.map((c) => toCommentJSON(c, { myVote: myVotes.get(c.id) ?? 0, isMod })));
}

// POST /api/posts/:postId/comments    body: { body, parentId? }
// Logged-in users only. parentId = the comment you reply to (omit for top level).
export async function createComment(req, res) {
  const { postId } = req.params;
  const text = readBody(req.body?.body);
  const parentId = req.body?.parentId ?? null;

  await findPostOr404(postId);

  // Replying: the parent must exist, be on THIS post, and still be visible.
  let path = '';
  if (parentId) {
    const parent = await Comment.findById(parentId);
    if (!parent || !parent.postId.equals(postId)) throw new HttpError(404, 'Parent comment not found');
    if (parent.isDeleted || parent.isRemoved) throw new HttpError(400, 'You cannot reply to this comment');
    // Materialized path: the parent's path plus the parent itself.
    // Top-level "" → reply "c1/" → reply-to-reply "c1/c2/" ...
    path = `${parent.path}${parent.id}/`;
  }

  const comment = await Comment.create({
    postId,
    parentId,
    path,
    author: req.user.id, // from the verified token, never from the request body
    body: text,
    upvotes: 1, // like Reddit, your comment starts with your own upvote
  });
  // ...and that upvote is a REAL vote: your arrow shows orange, and you can take it back.
  await CommentVote.create({ user: req.user.id, comment: comment._id, value: 1 });

  // $inc is atomic: two people commenting at the same moment both get counted.
  await Post().updateOne({ _id: postId }, { $inc: { commentCount: 1 } });

  await comment.populate('author', 'username');
  res.status(201).json(toCommentJSON(comment, { myVote: 1, isMod: await viewerIsMod(req, postId) }));

  // AFTER answering: the AI checks the comment in the background (utils/moderation.js).
  moderateInBackground(comment);
}

// PUT /api/comments/:id    body: { body }
// Only the author, and only while the comment is still visible.
export async function updateComment(req, res) {
  const comment = await findCommentOr404(req.params.id);
  assertOwner(comment, req.user, 'edit');
  if (comment.isDeleted || comment.isRemoved) throw new HttpError(400, 'This comment can no longer be edited');

  comment.body = readBody(req.body?.body);
  comment.isEdited = true;
  await comment.save();
  res.json(
    toCommentJSON(comment, {
      myVote: await findMyVote(req.user, comment._id),
      isMod: await viewerIsMod(req, comment.postId),
    })
  );

  // New text = check it again (like Reddit's AutoModerator does on edits).
  moderateInBackground(comment);
}

// DELETE /api/comments/:id
// Soft delete by the author: the comment stays (so its replies keep their
// place in the tree), but the text is really erased and it shows "[deleted]".
export async function deleteComment(req, res) {
  const comment = await findCommentOr404(req.params.id);
  assertOwner(comment, req.user, 'delete');

  if (!comment.isDeleted) {
    comment.isDeleted = true;
    comment.body = '';
    await comment.save();
  }
  res.json(
    toCommentJSON(comment, {
      myVote: await findMyVote(req.user, comment._id),
      isMod: await viewerIsMod(req, comment.postId),
    })
  );
}

// POST /api/comments/:id/remove
// Moderators of the post's community only. Shows "[removed]".
export async function removeComment(req, res) {
  const comment = await findCommentOr404(req.params.id);

  // The real security check: the SERVER asks the database who the moderators are.
  await assertModerator(req, comment, 'remove');

  if (!comment.isRemoved) {
    comment.isRemoved = true;
    comment.body = '';
    // Removing a flagged comment answers the flag: it leaves the review list.
    comment.isFlagged = false;
    comment.flagReason = '';
    await comment.save();
  }
  res.json(toCommentJSON(comment, { myVote: await findMyVote(req.user, comment._id), isMod: true }));
}

// POST /api/comments/:id/approve
// Moderators only. "The AI was wrong, this comment is fine": clears the flag
// and keeps the comment (Reddit's "Approve" button in the mod queue).
export async function approveComment(req, res) {
  const comment = await findCommentOr404(req.params.id);
  await assertModerator(req, comment, 'approve');

  if (comment.isFlagged) {
    comment.isFlagged = false;
    comment.flagReason = '';
    await comment.save({ timestamps: false }); // approving is not an edit
  }
  res.json(toCommentJSON(comment, { myVote: await findMyVote(req.user, comment._id), isMod: true }));
}

// POST /api/comments/:id/vote    body: { value: 1 | 0 | -1 }
// Logged-in users only. The client sends the vote it WANTS to end up with
// (1 = upvote, -1 = downvote, 0 = no vote), not "toggle". So sending the same
// request twice gives the same result, and a double-click can't count twice.
export async function voteComment(req, res) {
  const { value } = req.body ?? {};
  if (![1, 0, -1].includes(value)) throw new HttpError(400, 'value must be 1, 0 or -1');

  const comment = await findCommentOr404(req.params.id);
  const filter = { user: req.user.id, comment: comment._id };

  // Swap the old vote for the new one in ONE atomic database step, and get the
  // OLD vote back (null if there was none). We need the old one to know how the
  // counters change. Two separate steps (read, then write) could race.
  async function swapVote() {
    if (value === 0) return CommentVote.findOneAndDelete(filter);
    // upsert: create the vote if it doesn't exist. returnDocument 'before' = give back the old one.
    return CommentVote.findOneAndUpdate(filter, { value }, { upsert: true, returnDocument: 'before' });
  }
  let old;
  try {
    old = await swapVote();
  } catch (err) {
    // Two first votes by the same user at the same moment: both try to create
    // the document, the unique index lets only one win. The loser just retries,
    // and this time it finds the document and updates it.
    if (err.code !== 11000) throw err;
    old = await swapVote();
  }

  const inc = voteDelta(old ? old.value : 0, value);
  let updated = comment;
  if (inc.upvotes !== 0 || inc.downvotes !== 0) {
    // $inc is atomic: many people voting at once are all counted.
    updated = await Comment.findByIdAndUpdate(comment._id, { $inc: inc }, { returnDocument: 'after' }).populate(
      'author',
      'username'
    );
  }
  res.json(toCommentJSON(updated, { myVote: value, isMod: await viewerIsMod(req, comment.postId) }));
}
