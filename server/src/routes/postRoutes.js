import { Router } from 'express';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import { createPost, getPost } from '../controllers/postController.js';

const router = Router();

// Team 2's login decides who is asking:
//   requireAuth  = must be logged in, otherwise 401 (anything that changes data)
//   optionalAuth = guests allowed too, req.user is null for them (reading)
router.post('/', requireAuth, createPost); // POST /api/posts      create a post
router.get('/:id', optionalAuth, getPost); // GET  /api/posts/:id  one post

export default router;
