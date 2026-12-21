import { Router } from 'express';
import { devAuth } from '../middleware/devAuth.js';
import { getSavedPosts, getSavedState, savePost, unsavePost } from '../controllers/savedPostController.js';

const router = Router();

// TEMPORARY: devAuth becomes requireAuth when Team 2's login is ready.
router.use(devAuth);

router.get('/', getSavedPosts); // GET    /api/saved?page=1      my saved posts
router.get('/:postId', getSavedState); // GET    /api/saved/:postId     { isSaved }
router.put('/:postId', savePost); // PUT    /api/saved/:postId     save
router.delete('/:postId', unsavePost); // DELETE /api/saved/:postId     unsave

export default router;
