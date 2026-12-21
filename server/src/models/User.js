import mongoose from '../config/mongoose.js';

// One document = one account.
const userSchema = new mongoose.Schema(
  {
    // Shown as u/<username>. Stored in lowercase, like community names,
    // so "Marwan" and "marwan" are the same account.
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      lowercase: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [20, 'Username must be at most 20 characters'],
      match: [/^[a-z0-9_-]+$/, 'Username can only use letters, numbers, - and _'],
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Enter a valid email'],
    },

    // Never the real password, only its bcrypt hash.
    // select: false = left out of every query unless we ask: .select('+passwordHash')
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },

    // The nice name shown on the profile.
    displayName: {
      type: String,
      trim: true,
      maxlength: [30, 'Display name must be at most 30 characters'],
      default: '',
    },

    // Reddit's "About" text.
    bio: {
      type: String,
      trim: true,
      maxlength: [200, 'About must be at most 200 characters'],
      default: '',
    },

    avatarUrl: { type: String, default: '' },

    // "Forgot password": a hash of the one-time reset code, and when it stops working.
    // Empty most of the time. select: false = never loaded unless we ask.
    passwordResetHash: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
  },
  {
    // Adds createdAt (shown as "cake day") and updatedAt.
    timestamps: true,

    // Our own transform REPLACES the shared one in config/mongoose.js,
    // so it removes _id too, and also removes the hash. Without this,
    // login (which loads the hash) would send it back to the browser.
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (doc, ret) => {
        delete ret._id;
        delete ret.passwordHash;
        delete ret.passwordResetHash;
        delete ret.passwordResetExpires;
      },
    },
  }
);

// Search (Etribby) can find users by name, like Community.js does for communities.
userSchema.index({ username: 'text', displayName: 'text' });

export default mongoose.model('User', userSchema);
