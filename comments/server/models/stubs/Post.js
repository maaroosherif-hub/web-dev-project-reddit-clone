// PRACTICE STUB. The real Post model belongs to Omar (Posts).
// Comments only need: which community the post is in, and a comment counter.
// Delete this file when Omar's model is in the repo.
import mongoose from 'mongoose';

const postSchema = new mongoose.Schema({
  title: { type: String, required: true },
  community: { type: mongoose.Schema.Types.ObjectId, ref: 'Community', required: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  commentCount: { type: Number, default: 0, min: 0 },
});

export default mongoose.models.Post || mongoose.model('Post', postSchema);
