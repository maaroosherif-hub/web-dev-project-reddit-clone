// ============================================================================
// Who is allowed to moderate a post's comments?
// Answer: the moderators of the community the post belongs to.
//
//   comment.postId → Post.community → Community.moderators
//
// This depends on how the Posts and Communities teams name their fields.
// If they name them differently, only this file changes.
// ============================================================================
import mongoose from 'mongoose';

export async function isModeratorOfPost(userId, postId) {
  if (!userId) return false;

  // mongoose.model('Post') looks up the model by name, so this file doesn't
  // import the other teams' files directly.
  const post = await mongoose.model('Post').findById(postId).select('community');
  if (!post) return false;

  // exists() is cheap: MongoDB only says yes/no, it doesn't send the document.
  const match = await mongoose.model('Community').exists({
    _id: post.community,
    moderators: userId, // "the moderators array contains userId"
  });
  return Boolean(match);
}
