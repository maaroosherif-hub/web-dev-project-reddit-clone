import mongoose from '../config/mongoose.js';

// Empty is allowed (no picture). Otherwise it must be a web link.
const pictureUrl = (label) => ({
  type: String,
  trim: true,
  maxlength: [500, `${label} link must be at most 500 characters`],
  match: [/^(https?:\/\/\S+)?$/, `${label} must be a link starting with http:// or https://`],
  default: '',
});

// One rule. _id: false because a rule is only ever used inside its community.
const ruleSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Every rule needs a title'],
      trim: true,
      maxlength: [100, 'Rule title must be at most 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Rule description must be at most 500 characters'],
      default: '',
    },
  },
  { _id: false }
);

const communitySchema = new mongoose.Schema(
  {
    // Shown as r/<name>. Stored in lowercase, so "WebDev" and "webdev" are the same community.
    name: {
      type: String,
      required: [true, 'Community name is required'],
      unique: true,
      trim: true,
      lowercase: true,
      minlength: [3, 'Name must be at least 3 characters'],
      maxlength: [21, 'Name must be at most 21 characters'],
      match: [/^[a-z0-9_]+$/, 'Name can only use letters, numbers and underscores'],
    },

    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description must be at most 500 characters'],
      default: '',
    },

    iconUrl: pictureUrl('Icon'),
    bannerUrl: pictureUrl('Banner'),

    // The user who created the community. The creator is its moderator.
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Rules shown on the community page, e.g. { title: 'Be kind', description: '...' }.
    rules: {
      type: [ruleSchema],
      validate: [(rules) => rules.length <= 15, 'A community can have at most 15 rules'],
    },

    // Kept up to date when users join or leave, so we never have to count memberships.
    memberCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

// Lets search find communities by words in their name or description.
communitySchema.index({ name: 'text', description: 'text' });

export default mongoose.model('Community', communitySchema);
