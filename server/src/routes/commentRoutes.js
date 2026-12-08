// ============================================================================
// Comment routes (Baher). Mounted in app.js with  app.use('/api', commentRoutes)
//
//   METHOD  URL                              WHO
//   GET     /api/posts/:postId/comments      anyone   ?sort=best|new
//   GET     /api/comments/:id/replies        anyone   ("N more replies")
//   POST    /api/posts/:postId/comments      logged in, not banned
//   PUT     /api/comments/:id                the author
//   DELETE  /api/comments/:id                the author
//   POST    /api/comments/:id/vote           logged in, not banned  { value: 1 | 0 | -1 }
//   POST    /api/comments/:id/remove         a moderator of the community
//   POST    /api/comments/:id/approve        a moderator (clears the AI's flag)
// ============================================================================
import { Router } from 'express';
import { devAuth } from '../middleware/devAuth.js';
import {
  getComments,
  getReplies,
  createComment,
  updateComment,
  deleteComment,
  voteComment,
  removeComment,
  approveComment,
} from '../controllers/commentController.js';

// TEMPORARY, like devAuth: reading works logged out, but if a user IS given
// (x-user-id header or DEV_USER_ID), we use it to show their votes and mod tools.
// Team 2's login will replace both.
function optionalAuth(req, res, next) {
  if (req.get('x-user-id') || process.env.DEV_USER_ID) return devAuth(req, res, next);
  req.user = null;
  next();
}

const router = Router();

router.get('/posts/:postId/comments', optionalAuth, getComments);
router.get('/comments/:id/replies', optionalAuth, getReplies);
router.post('/posts/:postId/comments', devAuth, createComment);
router.put('/comments/:id', devAuth, updateComment);
router.delete('/comments/:id', devAuth, deleteComment);
router.post('/comments/:id/vote', devAuth, voteComment);
router.post('/comments/:id/remove', devAuth, removeComment);
router.post('/comments/:id/approve', devAuth, approveComment);

export default router;
