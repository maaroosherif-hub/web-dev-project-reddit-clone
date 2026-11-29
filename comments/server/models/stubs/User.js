// PRACTICE STUB. The real User model belongs to Team 2 (auth).
// Comments only need two things from a user: its id and its username.
// Delete this file when Team 2's model is in the repo.
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
});

export default mongoose.models.User || mongoose.model('User', userSchema);
