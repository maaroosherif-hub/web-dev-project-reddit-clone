import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getSavedPosts, getSavedState, savePost, unsavePost } from '../controllers/savedPostController.js';

const router = Router();

// Saved posts are private, so every route needs a login.
router.use(requireAuth);

router.get('/', getSavedPosts); // GET    /api/saved?page=1      my saved posts
router.get('/:postId', getSavedState); // GET    /api/saved/:postId     { isSaved }
router.put('/:postId', savePost); // PUT    /api/saved/:postId     save
router.delete('/:postId', unsavePost); // DELETE /api/saved/:postId     unsave

export default router;
