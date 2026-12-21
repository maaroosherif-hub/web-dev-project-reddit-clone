// ============================================================================
// Comment controller (Baher): the code that runs for each comments endpoint.
//
// Every function follows the same steps:
//   1. read the input (URL params, query, body)
//   2. validate it            → 400 if it's wrong
//   3. load what it needs     → 404 if it doesn't exist
//   4. check permissions      → 401 / 403 if you're not allowed
//   5. change the database and send back the result
//
// Errors are THROWN with httpError(status, message). Express 5 passes them to
// the error handler at the end of app.js, which sends { message }.
//
// Other features' models (Post by Omar, User by Team 2) are looked up BY NAME
// with mongoose.model('Post'), so this file doesn't import their files.
// ============================================================================
import mongoose from '../config/mongoose.js';
import Comment from '../models/Comment.js';
import CommentVote from '../models/CommentVote.js';
import { wilsonScore } from '../utils/wilson.js';
import { limitThread } from '../utils/limitThread.js';
import { canModerate, isBanned } from '../utils/moderation.js';
import { moderateInBackground } from '../utils/aiModeration.js';
import { httpError } from '../utils/httpError.js';
import { notify } from '../utils/notify.js';

const MAX_LENGTH = 10000;

const Post = () => mongoose.model('Post');

// ---------------------------------------------------------------- helpers

// Adds the author's username, IF the User model exists yet (Team 2).
// Until then the author is just an id, and the frontend shows a short name.
function withAuthor(query) {
  return mongoose.models.User ? query.populate('author', 'username') : query;
}

// The author as the frontend gets it: { id, username }, or null for a deleted comment.
function authorJSON(comment) {
  if (comment.isDeleted || !comment.author) return null; // deleted hides WHO wrote it too
  const author = comment.author;
  if (author.username !== undefined) return { id: author.id, username: author.username }; // populated
  return { id: author.toString(), username: null }; // only the id (no User model yet)
}

// The author's id, whether `author` is populated or not.
const authorId = (comment) => (comment.author?._id ?? comment.author)?.toString();

// Turns a comment from the database into what the frontend gets.
// myVote      = how the person ASKING voted: 1, -1, or 0 (no vote / logged out).
// moreReplies = how many comments under this one were not sent yet ("N more replies").
// isMod       = the person asking moderates this community. Only moderators see
//               the AI's flag and its reason; everyone else gets isFlagged: false.
function toCommentJSON(comment, { myVote = 0, moreReplies = 0, isMod = false } = {}) {
  return {
    id: comment.id,
    postId: comment.postId.toString(),
    parentId: comment.parentId ? comment.parentId.toString() : null,
    depth: comment.path.split('/').length - 1, // "a/b/" → 2 ancestors → depth 2
    author: authorJSON(comment),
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

// Checks the comment text and returns it trimmed.
function readBody(body) {
  if (typeof body !== 'string' || body.trim() === '') throw httpError(400, 'Comment cannot be empty');
  const text = body.trim();
  if (text.length > MAX_LENGTH) throw httpError(400, `Comment is too long (max ${MAX_LENGTH} characters)`);
  return text;
}

async function findCommentOr404(commentId) {
  const comment = await withAuthor(Comment.findById(commentId));
  if (!comment) throw httpError(404, 'Comment not found');
  return comment;
}

// The post a comment belongs to. Drafts are a separate model (Omar), so a draft
// is never found here.
async function findPostOr404(postId) {
  const post = await Post().findById(postId).select('community author isDeleted isRemoved');
  if (!post) throw httpError(404, 'Post not found');
  return post;
}

// New comments only on normal posts. Like Reddit, a deleted or removed post
// keeps its comments visible, but nobody can add more.
function assertOpen(post) {
  if (post.isDeleted || post.isRemoved) throw httpError(400, 'This post no longer accepts comments');
}

// Banned users can read but not write (Taher's ban list).
async function assertNotBanned(user, post) {
  if (await isBanned(user.id, post.community)) throw httpError(403, 'You are banned from this community');
}

// Only the person who wrote a comment may edit or delete it.
function assertOwner(comment, user, verb) {
  if (authorId(comment) !== user.id) throw httpError(403, `You can only ${verb} your own comments`);
}

// Does the logged-in user moderate this post's community? (false when logged out)
async function viewerIsMod(user, post) {
  return user ? canModerate(user.id, post.community) : false;
}

async function assertModerator(user, post, verb) {
  if (!(await canModerate(user.id, post.community))) throw httpError(403, `Only moderators can ${verb} comments`);
}

// How this user voted on one comment: 1, -1, or 0.
async function findMyVote(user, commentId) {
  if (!user) return 0;
  const vote = await CommentVote.findOne({ user: user.id, comment: commentId });
  return vote ? vote.value : 0;
}

// The user's votes on a list of comments, as a Map: comment id → 1 or -1. ONE query.
async function findMyVotes(user, comments) {
  if (!user) return new Map();
  const votes = await CommentVote.find({ user: user.id, comment: { $in: comments.map((c) => c._id) } });
  return new Map(votes.map((v) => [v.comment.toString(), v.value]));
}

// How the two counters change when a vote goes from `before` to `after` (each 1, -1 or 0).
//   0 → 1 : up +1      1 → 0 : up -1      1 → -1 : up -1, down +1
export function voteDelta(before, after) {
  return {
    upvotes: Number(after === 1) - Number(before === 1),
    downvotes: Number(after === -1) - Number(before === -1),
  };
}

// How each sort order compares two comments.
// Best: Wilson score first. It only counts UPvotes, so every comment with no
// upvotes ties at 0 (no votes, 1 downvote, 5 downvotes...). Then the higher
// score (upvotes - downvotes) wins, so a downvoted comment sinks below one
// with no votes. Last, the newer comment.
const newestFirst = (a, b) => b.createdAt - a.createdAt;
const higherScore = (a, b) => b.upvotes - b.downvotes - (a.upvotes - a.downvotes);
const SORTS = {
  best: (a, b) =>
    wilsonScore(b.upvotes, b.downvotes) - wilsonScore(a.upvotes, a.downvotes) || higherScore(a, b) || newestFirst(a, b),
  new: newestFirst,
};

function readSort(query) {
  const sort = query.sort ?? 'best';
  if (!SORTS[sort]) throw httpError(400, 'sort must be "best" or "new"');
  return sort;
}

// ---------------------------------------------------------------- endpoints

// GET /api/posts/:postId/comments?sort=best|new
// Anyone can read. Returns the FLAT list; the frontend builds the tree.
export async function getComments(req, res) {
  const sort = readSort(req.query);
  const post = await findPostOr404(req.params.postId);

  // One query for the whole thread. The { postId, path } index makes it fast.
  const comments = await withAuthor(Comment.find({ postId: post._id }));
  comments.sort(SORTS[sort]); // sorting the flat list sorts every level of the tree

  // Like Reddit, a big thread is not sent whole (see utils/limitThread.js).
  const { visible, moreReplies } = limitThread(comments);

  const myVotes = await findMyVotes(req.user, visible);
  const isMod = await viewerIsMod(req.user, post);
  res.json(
    visible.map((c) => toCommentJSON(c, { myVote: myVotes.get(c.id) ?? 0, moreReplies: moreReplies.get(c.id) ?? 0, isMod }))
  );
}

// GET /api/comments/:id/replies?sort=best|new
// "N more replies" was clicked: send EVERYTHING under this comment. The replies
// of X are the comments whose path starts with X's path + X's id + "/".
// A regex starting with ^ can use the { postId, path } index.
export async function getReplies(req, res) {
  const sort = readSort(req.query);
  const parent = await findCommentOr404(req.params.id);
  const post = await findPostOr404(parent.postId);

  const prefix = `${parent.path}${parent.id}/`; // only hex ids and "/", nothing to escape
  const replies = await withAuthor(Comment.find({ postId: parent.postId, path: { $regex: `^${prefix}` } }));
  replies.sort(SORTS[sort]);

  const myVotes = await findMyVotes(req.user, replies);
  const isMod = await viewerIsMod(req.user, post);
  res.json(replies.map((c) => toCommentJSON(c, { myVote: myVotes.get(c.id) ?? 0, isMod })));
}

// POST /api/posts/:postId/comments    body: { body, parentId? }
export async function createComment(req, res) {
  const text = readBody(req.body?.body);
  const parentId = req.body?.parentId ?? null;
  const post = await findPostOr404(req.params.postId);
  assertOpen(post);
  await assertNotBanned(req.user, post);

  // Replying: the parent must exist, be on THIS post, and still be visible.
  let path = '';
  let parent = null;
  if (parentId) {
    parent = await Comment.findById(parentId);
    if (!parent || !parent.postId.equals(post._id)) throw httpError(404, 'Parent comment not found');
    if (parent.isDeleted || parent.isRemoved) throw httpError(400, 'You cannot reply to this comment');
    path = `${parent.path}${parent.id}/`; // materialized path: parent's path + the parent
  }

  const comment = await Comment.create({
    postId: post._id,
    parentId,
    path,
    author: req.user.id, // from the login, never from the request body
    body: text,
    upvotes: 1, // like Reddit, your comment starts with your own upvote...
  });
  await CommentVote.create({ user: req.user.id, comment: comment._id, value: 1 }); // ...and it's a real vote

  // $inc is atomic: two people commenting at the same moment both get counted.
  await Post().updateOne({ _id: post._id }, { $inc: { commentCount: 1 } });

  if (mongoose.models.User) await comment.populate('author', 'username');
  res.status(201).json(toCommentJSON(comment, { myVote: 1, isMod: await viewerIsMod(req.user, post) }));

  // AFTER answering: the AI checks the comment in the background (utils/aiModeration.js).
  moderateInBackground(comment);

  // Tell the parent comment's author (a reply) or the post's author (a new comment).
  notify({
    user: parent ? parent.author : post.author,
    type: parent ? 'reply_to_comment' : 'comment_on_post',
    actor: req.user.id,
    post: post._id,
    comment: comment._id,
    community: post.community,
  });
}

// PUT /api/comments/:id    body: { body }
// Only the author, only while the comment is visible, and only on an open post.
export async function updateComment(req, res) {
  const comment = await findCommentOr404(req.params.id);
  assertOwner(comment, req.user, 'edit');
  if (comment.isDeleted || comment.isRemoved) throw httpError(400, 'This comment can no longer be edited');
  const post = await findPostOr404(comment.postId);
  assertOpen(post);
  await assertNotBanned(req.user, post);

  comment.body = readBody(req.body?.body);
  comment.isEdited = true;
  await comment.save();
  res.json(
    toCommentJSON(comment, { myVote: await findMyVote(req.user, comment._id), isMod: await viewerIsMod(req.user, post) })
  );

  moderateInBackground(comment); // new text = check it again
}

// DELETE /api/comments/:id
// Soft delete by the author: the comment stays (so its replies keep their place),
// but the text is really erased and it shows "[deleted]". Allowed even when banned.
export async function deleteComment(req, res) {
  const comment = await findCommentOr404(req.params.id);
  assertOwner(comment, req.user, 'delete');
  const post = await findPostOr404(comment.postId);

  if (!comment.isDeleted) {
    comment.isDeleted = true;
    comment.body = '';
    await comment.save();
  }
  res.json(
    toCommentJSON(comment, { myVote: await findMyVote(req.user, comment._id), isMod: await viewerIsMod(req.user, post) })
  );
}

// POST /api/comments/:id/remove
// Moderators only (Taher's canModerate). Shows "[removed]".
export async function removeComment(req, res) {
  const comment = await findCommentOr404(req.params.id);
  const post = await findPostOr404(comment.postId);
  await assertModerator(req.user, post, 'remove');

  if (!comment.isRemoved) {
    comment.isRemoved = true;
    comment.body = '';
    comment.isFlagged = false; // removing answers the AI's flag
    comment.flagReason = '';
    await comment.save();
  }
  res.json(toCommentJSON(comment, { myVote: await findMyVote(req.user, comment._id), isMod: true }));
}

// POST /api/comments/:id/approve
// Moderators only: "the AI was wrong, this comment is fine". Clears the flag.
export async function approveComment(req, res) {
  const comment = await findCommentOr404(req.params.id);
  const post = await findPostOr404(comment.postId);
  await assertModerator(req.user, post, 'approve');

  if (comment.isFlagged) {
    comment.isFlagged = false;
    comment.flagReason = '';
    await comment.save({ timestamps: false }); // approving is not an edit
  }
  res.json(toCommentJSON(comment, { myVote: await findMyVote(req.user, comment._id), isMod: true }));
}

// POST /api/comments/:id/vote    body: { value: 1 | 0 | -1 }
// The client sends the vote it WANTS (not "toggle"), so sending it twice is harmless.
export async function voteComment(req, res) {
  const { value } = req.body ?? {};
  if (![1, 0, -1].includes(value)) throw httpError(400, 'value must be 1, 0 or -1');

  const comment = await findCommentOr404(req.params.id);
  const post = await findPostOr404(comment.postId);
  await assertNotBanned(req.user, post);
  const filter = { user: req.user.id, comment: comment._id };

  // Swap the old vote for the new one in ONE atomic step and get the OLD one back,
  // to know how the counters change. Read-then-write could race.
  async function swapVote() {
    if (value === 0) return CommentVote.findOneAndDelete(filter);
    return CommentVote.findOneAndUpdate(filter, { value }, { upsert: true, returnDocument: 'before' });
  }
  let old;
  try {
    old = await swapVote();
  } catch (err) {
    // Two first votes at the same moment: the unique index lets one win, the other retries.
    if (err.code !== 11000) throw err;
    old = await swapVote();
  }

  const inc = voteDelta(old ? old.value : 0, value);
  let updated = comment;
  if (inc.upvotes !== 0 || inc.downvotes !== 0) {
    updated = await withAuthor(Comment.findByIdAndUpdate(comment._id, { $inc: inc }, { returnDocument: 'after' }));
  }
  res.json(toCommentJSON(updated, { myVote: value, isMod: await viewerIsMod(req.user, post) }));
}
