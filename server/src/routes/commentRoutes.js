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
// Team 2's real login: the server checks the token's signature, so nobody can
// pretend to be someone else (the old devAuth trusted an x-user-id header).
//   requireAuth  = must be logged in, otherwise 401 (anything that changes data)
//   optionalAuth = guests can read too; logged in, we know whose votes and mod tools to show
import { requireAuth, optionalAuth } from '../middleware/auth.js';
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

const router = Router();

router.get('/posts/:postId/comments', optionalAuth, getComments);
router.get('/comments/:id/replies', optionalAuth, getReplies);
router.post('/posts/:postId/comments', requireAuth, createComment);
router.put('/comments/:id', requireAuth, updateComment);
router.delete('/comments/:id', requireAuth, deleteComment);
router.post('/comments/:id/vote', requireAuth, voteComment);
router.post('/comments/:id/remove', requireAuth, removeComment);
router.post('/comments/:id/approve', requireAuth, approveComment);

export default router;
