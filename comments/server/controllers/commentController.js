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
import { wilsonScore } from '../utils/wilson.js';
import { isModeratorOfPost } from '../utils/permissions.js';
import { HttpError } from '../utils/httpError.js';

const MAX_LENGTH = 10000;

// Other teams' model, looked up by name (see utils/permissions.js).
const Post = () => mongoose.model('Post');

// ---------------------------------------------------------------- helpers

// Turns a comment from the database into what the frontend gets.
// Same shape as the mock in client/src/api/mock/commentsMock.js.
function toCommentJSON(comment) {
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
    isDeleted: comment.isDeleted,
    isRemoved: comment.isRemoved,
    isEdited: comment.isEdited,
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
  const sort = req.query.sort ?? 'best';
  if (!SORTS[sort]) throw new HttpError(400, 'sort must be "best" or "new"');

  await findPostOr404(postId);

  // One query for the whole thread. The { postId, path } index makes it fast.
  const comments = await Comment.find({ postId }).populate('author', 'username');

  // Sorting the flat list sorts every level of the tree, because
  // buildCommentTree keeps the order it receives.
  comments.sort(SORTS[sort]);
  res.json(comments.map(toCommentJSON));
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

  // $inc is atomic: two people commenting at the same moment both get counted.
  await Post().updateOne({ _id: postId }, { $inc: { commentCount: 1 } });

  await comment.populate('author', 'username');
  res.status(201).json(toCommentJSON(comment));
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
  res.json(toCommentJSON(comment));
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
  res.json(toCommentJSON(comment));
}

// POST /api/comments/:id/remove
// Moderators of the post's community only. Shows "[removed]".
export async function removeComment(req, res) {
  const comment = await findCommentOr404(req.params.id);

  // The real security check: the SERVER asks the database who the moderators are.
  if (!(await isModeratorOfPost(req.user.id, comment.postId))) {
    throw new HttpError(403, 'Only moderators can remove comments');
  }

  if (!comment.isRemoved) {
    comment.isRemoved = true;
    comment.body = '';
    await comment.save();
  }
  res.json(toCommentJSON(comment));
}
