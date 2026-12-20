// ============================================================================
// Comment model — how ONE comment is stored in MongoDB.
// Test it with:  npm run test:model
// ============================================================================

import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema(
  // ---------------- Argument 1: the fields ----------------
  {
    // Which post this comment belongs to.
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Post',
      required: true,
    },

    // The comment this one replies to. null = top-level comment.
    parentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Comment',
      default: null,
    },

    // Ancestry of the comment, e.g. "c1/c5/". Filled in by the controller.
    // Lets us load a whole thread, or one branch, with a single query.
    path: {
      type: String,
      default: '',
    },

    // Who wrote it.
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // The comment text. trim runs BEFORE required, so "   " becomes ""
    // and fails the required check.
    // Required only while the comment is alive: when it's deleted or removed
    // we erase the text (body = ''), and that must still save.
    body: {
      type: String,
      required: [
        function () {
          return !this.isDeleted && !this.isRemoved;
        },
        'Comment cannot be empty',
      ],
      trim: true,
      maxlength: 10000,
    },

    // Vote counts. min: 0 because a count can never be negative.
    upvotes: { type: Number, default: 0, min: 0 },
    downvotes: { type: Number, default: 0, min: 0 },

    // Status flags.
    isDeleted: { type: Boolean, default: false }, // author deleted it → "[deleted]"
    isRemoved: { type: Boolean, default: false }, // moderator removed it → "[removed]"
    isEdited: { type: Boolean, default: false }, // body changed after posting
    isFlagged: { type: Boolean, default: false }, // the AI moderator thinks it breaks a rule → a mod reviews it
    flagReason: { type: String, default: '' }, // e.g. "Be respectful — Calls the other user an idiot." (mods only)
  },

  // ---------------- Argument 2: options for the whole schema ----------------
  {
    // Adds createdAt and updatedAt, and keeps updatedAt current on every save.
    timestamps: true,

    // Runs whenever a comment is turned into JSON (e.g. res.json(comment)).
    toJSON: {
      virtuals: true, // include the built-in "id" virtual (the string form of _id)
      transform: (doc, ret) => {
        // Team rule: the API returns id, never _id.
        delete ret._id;
        delete ret.__v; // Mongoose's internal version number, useless to the frontend
        return ret;
      },
    },
  }
);

// Loading a thread = "find every comment of post X, ordered by path".
// This index makes that query fast instead of scanning the whole collection.
commentSchema.index({ postId: 1, path: 1 });

// Turn the schema into a model. MongoDB stores the documents in a collection
// called "comments" (Mongoose makes the name lowercase and plural).
export default mongoose.model('Comment', commentSchema);
