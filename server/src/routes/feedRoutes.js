import express from 'express';
import { optionalAuth } from '../middleware/auth.js';
import { getFeed } from '../controllers/feedController.js';

const router = express.Router();

// The feed is readable logged out. optionalAuth (Team 2) sets req.user to null for guests,
// and getFeed already handles that: all communities, and no userVote.
router.get('/feed', optionalAuth, getFeed);

export default router;
