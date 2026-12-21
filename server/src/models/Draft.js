import mongoose from '../config/mongoose.js';

// A post that isn't published yet (slice 6). Only its author can ever see it.
//
// Why a separate collection instead of an "isDraft" flag on Post?
// Every list in the app (community page, profiles, saved posts, search, the feed)
// reads the posts collection, written by different teammates. With a flag, EACH of
// those queries would need "isDraft: false", and one forgotten filter would leak
// someone's private draft. Here, drafts simply are not posts, so they can't leak.
//
// Drafts are half-finished on purpose: the title may be empty and the community not
// chosen yet. Every post rule is checked when the draft is PUBLISHED (publishDraft).
// Image drafts aren't supported: the image would have to be uploaded to keep it.
const draftSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    community: { type: mongoose.Schema.Types.ObjectId, ref: 'Community', default: null },
    type: {
      type: String,
      enum: { values: ['text', 'link'], message: 'Drafts can be text or link posts' },
      default: 'text',
    },
    // Same length limits as Post, so a draft can always fit when published.
    title: { type: String, trim: true, maxlength: [300, 'Title must be at most 300 characters'], default: '' },
    body: { type: String, maxlength: [40000, 'Body must be at most 40,000 characters'], default: '' },
    url: { type: String, trim: true, maxlength: [2000, 'Link must be at most 2000 characters'], default: '' },
  },
  { timestamps: true } // updatedAt = "last saved"
);

// Fast "my drafts, last saved first".
draftSchema.index({ author: 1, updatedAt: -1 });

export default mongoose.model('Draft', draftSchema);
