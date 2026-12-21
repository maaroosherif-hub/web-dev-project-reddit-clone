import { Router } from 'express';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import {
  getProfile,
  getUserPosts,
  getUserComments,
  updateMe,
  changePassword,
} from '../controllers/userController.js';

// Mounted in app.js at /api/users.
const router = Router();

// Your own account (needs a token). These are PATCH, so they never clash with
// GET /:username below. "me" can't be a username anyway: names need 3+ letters.
router.patch('/me', requireAuth, updateMe);
router.patch('/me/password', requireAuth, changePassword);

// Anyone's public profile. optionalAuth = works logged out, but if you ARE
// logged in it knows who you are (for isMe).
router.get('/:username', optionalAuth, getProfile);
router.get('/:username/posts', optionalAuth, getUserPosts); // optionalAuth: to send your votes
router.get('/:username/comments', getUserComments);

export default router;
