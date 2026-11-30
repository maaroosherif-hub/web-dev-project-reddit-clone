import mongoose from '../config/mongoose.js';

// One document means "this user is banned from this community".
const banSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    community: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Community',
      required: true,
    },
    reason: {
      type: String,
      trim: true,
      maxlength: [200, 'Reason must be at most 200 characters'],
      default: '',
    },
    // The moderator who banned them.
    bannedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

// A user can be banned from a community only once.
banSchema.index({ user: 1, community: 1 }, { unique: true });

// Lists the bans of one community fast (mod tools page).
banSchema.index({ community: 1 });

export default mongoose.model('Ban', banSchema);
