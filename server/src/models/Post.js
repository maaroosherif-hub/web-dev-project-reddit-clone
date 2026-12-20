import mongoose from '../config/mongoose.js';

// The preview card shown for link posts (filled by the server in slice 4).
// _id: false because it only ever lives inside its post.
const linkPreviewSchema = new mongoose.Schema(
  {
    title: { type: String, default: '' },
    description: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    siteName: { type: String, default: '' },
  },
  { _id: false }
);

const postSchema = new mongoose.Schema(
  {
    // Shown big at the top. Like Reddit, it can't be edited after posting.
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true, // "  hi  " → "hi", so a title of only spaces fails "required"
      maxlength: [300, 'Title must be at most 300 characters'],
    },

    // What kind of post. Can't change after creation.
    type: {
      type: String,
      enum: { values: ['text', 'image', 'link'], message: 'Type must be text, image or link' },
      default: 'text',
    },

    // Text posts: the body (markdown later, slice 5). Optional, like on Reddit.
    body: {
      type: String,
      trim: true,
      maxlength: [40000, 'Body must be at most 40,000 characters'],
      default: '',
    },

    // Image posts (slice 3). The public id lets us delete the file from Cloudinary.
    imageUrl: { type: String, default: '' },
    imagePublicId: { type: String, default: '' },

    // Link posts (slice 4).
    url: { type: String, default: '' },
    linkPreview: { type: linkPreviewSchema, default: undefined },

    // References: we store the ids, and look up names when we show the post.
    community: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Community',
      required: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Counters owned by other features:
    //   score        → Team 3 (voting) changes it with $inc
    //   commentCount → Baher (comments) changes it
    score: { type: Number, default: 0 },
    commentCount: { type: Number, default: 0, min: 0 },

    // Soft delete (slice 2): the post stays in the database, only marked.
    isDeleted: { type: Boolean, default: false }, // the author deleted it → "[deleted]"
    isRemoved: { type: Boolean, default: false }, // a moderator removed it → "[removed by moderator]"
    isEdited: { type: Boolean, default: false }, // the body changed after posting
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

// Fast "newest posts of this community" (community page, Team 3's feed).
postSchema.index({ community: 1, createdAt: -1 });
// Fast "newest posts of this user" (profile page, Team 2).
postSchema.index({ author: 1, createdAt: -1 });
// Lets Team 2's search find posts by words in the title or body.
postSchema.index({ title: 'text', body: 'text' });

export default mongoose.model('Post', postSchema);
