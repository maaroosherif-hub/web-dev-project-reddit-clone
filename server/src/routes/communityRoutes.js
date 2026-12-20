import { Router } from 'express';
import { devAuth } from '../middleware/devAuth.js';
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

// TEMPORARY: devAuth becomes requireAuth when Team 2's login is ready.
router.use(devAuth);

router.post('/', createCommunity);
router.get('/mine', getMyCommunities); // must come before '/:name', or "mine" is read as a name
router.get('/:name', getCommunity);
router.post('/:name/join', joinCommunity);
router.delete('/:name/join', leaveCommunity);
router.get('/:name/posts', getCommunityPosts);

// Moderator tools (the controller checks that the user is the moderator).
router.patch('/:name', updateCommunity);
router.post('/:name/posts/:postId/remove', removeCommunityPost);
router.get('/:name/members', getMembers);
router.get('/:name/bans', getBans);
router.post('/:name/bans', banUser);
router.delete('/:name/bans/:userId', unbanUser);

export default router;
