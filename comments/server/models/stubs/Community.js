// PRACTICE STUB. The real Community model belongs to another team.
// Comments only need to know who the moderators are.
// Delete this file when the real model is in the repo.
import mongoose from 'mongoose';

const communitySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  moderators: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  // Same shape as the Communities team's rules. The AI moderator reads them.
  rules: [{ title: String, description: String }],
});

export default mongoose.models.Community || mongoose.model('Community', communitySchema);
