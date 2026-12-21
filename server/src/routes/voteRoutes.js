import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { votePost } from '../controllers/voteController.js';

const router = express.Router();

// Voting needs a login (Team 2's requireAuth: no valid token → 401).
router.post('/posts/:id/vote', requireAuth, votePost);

export default router;
