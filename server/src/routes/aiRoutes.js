import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { summarizePost } from '../controllers/aiController.js';

const router = Router();

router.post('/summarize/:postId', requireAuth, summarizePost);

export default router;