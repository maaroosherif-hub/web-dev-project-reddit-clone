import mongoose from '../config/mongoose.js';

// One document = one message in a chat.
const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    body: {
      type: String,
      required: [true, 'Message is empty'],
      trim: true,
      maxlength: [2000, 'Message must be at most 2000 characters'],
    },
    // When the other person opened the chat. null = not read yet.
    readAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// The messages of one chat, newest first, for paging back through older ones.
// We sort by _id: MongoDB ids grow with time, and unlike createdAt two messages never share one.
messageSchema.index({ conversation: 1, _id: -1 });

// Counting my unread messages in a chat.
messageSchema.index({ conversation: 1, sender: 1, readAt: 1 });

export default mongoose.model('Message', messageSchema);
