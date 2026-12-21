import mongoose from '../config/mongoose.js';

// One document means "this user saved this post".
const savedPostSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    post: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Post',
      required: true,
    },
  },
  { timestamps: true }
);

// A user can save a post only once. Also finds "did I save this post?" fast.
savedPostSchema.index({ user: 1, post: 1 }, { unique: true });

// My saved posts, newest first (the Saved page).
savedPostSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('SavedPost', savedPostSchema);
