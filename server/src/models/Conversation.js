import mongoose from '../config/mongoose.js';

// One document = one private chat between two users.
const conversationSchema = new mongoose.Schema(
  {
    // The two people in the chat.
    participants: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      validate: [(list) => list.length === 2, 'A chat has exactly two people'],
    },

    // The two ids sorted and joined, e.g. "64a...:64b...". It is the same whoever
    // starts the chat, and it is unique, so two people only ever have one chat.
    key: {
      type: String,
      required: true,
      unique: true,
    },

    // A copy of the newest message, so the inbox doesn't need to look up messages.
    lastMessage: {
      body: { type: String, default: '' },
      sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      createdAt: { type: Date },
    },
  },
  { timestamps: true }
);

// My inbox: the chats I'm in, the most recently active first.
conversationSchema.index({ participants: 1, updatedAt: -1 });

// The key for a pair of users, whatever order they come in.
conversationSchema.statics.keyFor = function (userIdA, userIdB) {
  return [userIdA.toString(), userIdB.toString()].sort().join(':');
};

export default mongoose.model('Conversation', conversationSchema);
