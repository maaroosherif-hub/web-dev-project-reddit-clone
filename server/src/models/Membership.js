import mongoose from '../config/mongoose.js';

// One document means "this user joined this community".
const membershipSchema = new mongoose.Schema(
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
  },
  { timestamps: true }
);

// A user can join a community only once. This index also finds "communities I joined" fast.
membershipSchema.index({ user: 1, community: 1 }, { unique: true });

// Finds the members of one community fast.
membershipSchema.index({ community: 1 });

export default mongoose.model('Membership', membershipSchema);
