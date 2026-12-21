import express from 'express';
import { devAuth } from '../middleware/devAuth.js';
import { getFeed } from '../controllers/feedController.js';

const router = express.Router();

// Like devAuth, but a missing user is fine: the feed is readable logged out.
// If devAuth fails, we ignore the error and carry on without req.user.
function optionalAuth(req, res, next) {
  devAuth(req, res, () => next());
}

router.get('/feed', optionalAuth, getFeed);

export default router;