import mongoose from 'mongoose';

// One document = one thing to tell a user ("u/sam replied to your comment").
// The text is made by the website from `type`, so it's not stored.
export const NOTIFICATION_TYPES = ['comment_on_post', 'reply_to_comment', 'post_upvoted', 'post_removed', 'banned'];

const notificationSchema = new mongoose.Schema(
  {
    // Who gets it.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    // Who did it (the commenter, the voter, the moderator).
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    post: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', default: null },
    comment: { type: mongoose.Schema.Types.ObjectId, ref: 'Comment', default: null },
    community: { type: mongoose.Schema.Types.ObjectId, ref: 'Community', default: null },
    // Upvotes are grouped: one notification per post, "5 upvotes" instead of 5 notifications.
    count: { type: Number, default: 1, min: 1 },
    readAt: { type: Date, default: null }, // null = not read yet
  },
  { timestamps: true }
);

// My notifications, newest first. updatedAt, not createdAt: a grouped upvote
// notification moves back to the top when a new upvote arrives.
notificationSchema.index({ user: 1, updatedAt: -1 });

export default mongoose.model('Notification', notificationSchema);
