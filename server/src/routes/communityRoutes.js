import { Router } from 'express';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import {
  createCommunity,
  getMyCommunities,
  getCommunity,
  joinCommunity,
  leaveCommunity,
  getCommunityPosts,
  removeCommunityPost,
  updateCommunity,
  getMembers,
  getBans,
  banUser,
  unbanUser,
} from '../controllers/communityController.js';

const router = Router();

// Team 2's login decides who is asking:
//   requireAuth  = must be logged in, otherwise 401 (anything that changes data, or "my" lists)
//   optionalAuth = guests can read too (req.user is null for them)
router.post('/', requireAuth, createCommunity);
router.get('/mine', requireAuth, getMyCommunities); // must come before '/:name', or "mine" is read as a name
router.get('/:name', optionalAuth, getCommunity);
router.post('/:name/join', requireAuth, joinCommunity);
router.delete('/:name/join', requireAuth, leaveCommunity);
router.get('/:name/posts', optionalAuth, getCommunityPosts);
router.get('/:name/members', optionalAuth, getMembers);

// Moderator tools (the controller checks that the user is the moderator).
router.patch('/:name', requireAuth, updateCommunity);
router.post('/:name/posts/:postId/remove', requireAuth, removeCommunityPost);
router.get('/:name/bans', requireAuth, getBans);
router.post('/:name/bans', requireAuth, banUser);
router.delete('/:name/bans/:userId', requireAuth, unbanUser);

export default router;
