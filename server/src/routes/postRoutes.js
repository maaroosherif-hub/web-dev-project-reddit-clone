import { Router } from 'express';
import { devAuth } from '../middleware/devAuth.js';
import { createPost, getPost } from '../controllers/postController.js';

const router = Router();

// TEMPORARY: devAuth becomes requireAuth when Team 2's login is ready.
router.use(devAuth);

router.post('/', createPost); // POST /api/posts      create a post
router.get('/:id', getPost); // GET  /api/posts/:id  one post

export default router;
