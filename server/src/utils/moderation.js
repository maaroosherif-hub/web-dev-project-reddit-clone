import Community from '../models/Community.js';
import Ban from '../models/Ban.js';

// Shared moderation checks. Other features (posts, comments) import these,
// so the "who is a moderator" rule lives in one place.

// The creator of a community is its moderator.
export function isModerator(userId, community) {
  return Boolean(userId) && community.creator.toString() === userId.toString();
}

// Accepts a community document or just its id, e.g. when removing a post:
//   if (!(await canModerate(req.user.id, post.community))) throw httpError(403, 'Only moderators can do that');
export async function canModerate(userId, communityOrId) {
  const community = communityOrId?.creator
    ? communityOrId
    : await Community.findById(communityOrId).select('creator');

  return Boolean(community) && isModerator(userId, community);
}

// True if the user is banned from the community. Posts/comments should check this before creating.
// A guest (no userId) is never banned. Without this check, { user: undefined } would match any ban.
export async function isBanned(userId, communityId) {
  if (!userId) return false;
  return Boolean(await Ban.exists({ user: userId, community: communityId }));
}
