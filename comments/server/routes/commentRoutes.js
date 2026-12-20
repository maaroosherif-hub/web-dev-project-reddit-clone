// ============================================================================
// Comment routes: which URL + method runs which controller function, and
// which middleware runs first.
//
//   METHOD  URL                              WHO
//   GET     /api/posts/:postId/comments      anyone
//   POST    /api/posts/:postId/comments      logged in
//   PUT     /api/comments/:id                the author
//   DELETE  /api/comments/:id                the author
//   POST    /api/comments/:id/remove         a moderator of the community
//   POST    /api/comments/:id/vote           logged in  { value: 1 | 0 | -1 }
//   GET     /api/comments/:id/replies        anyone     ("N more replies")
//   POST    /api/comments/:id/approve        a moderator (clears the AI's flag)
//
// Mounted in app.js with  app.use('/api', commentRoutes)
// ============================================================================
import { Router } from 'express';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import {
  getComments,
  createComment,
  updateComment,
  deleteComment,
  removeComment,
  voteComment,
  getReplies,
  approveComment,
} from '../controllers/commentController.js';

const router = Router();

router.get('/posts/:postId/comments', optionalAuth, getComments);
router.post('/posts/:postId/comments', requireAuth, createComment);
router.put('/comments/:id', requireAuth, updateComment);
router.delete('/comments/:id', requireAuth, deleteComment);
router.post('/comments/:id/remove', requireAuth, removeComment);
router.post('/comments/:id/vote', requireAuth, voteComment);
router.get('/comments/:id/replies', optionalAuth, getReplies);
router.post('/comments/:id/approve', requireAuth, approveComment);

export default router;
