// ============================================================================
// CommentVote model: ONE document = "this user voted on this comment".
//
// Why a separate collection instead of an array inside each comment?
//   - The comment keeps only the COUNTS (upvotes, downvotes), so loading a
//     thread never has to count votes.
//   - This collection remembers WHO voted and WHICH way, so a user can't vote
//     twice, and can take a vote back or switch it (like Reddit).
//   - An array of voters inside a popular comment would grow without limit.
// ============================================================================
import mongoose from '../config/mongoose.js';

const commentVoteSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    comment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Comment',
      required: true,
    },
    // 1 = upvote, -1 = downvote. "No vote" is stored as NO document at all.
    value: {
      type: Number,
      enum: [1, -1],
      required: true,
    },
  },
  { timestamps: true }
);

// The database itself refuses a second vote by the same user on the same comment.
// It also makes "find my votes on these comments" fast (the query starts with user).
commentVoteSchema.index({ user: 1, comment: 1 }, { unique: true });

export default mongoose.model('CommentVote', commentVoteSchema);
