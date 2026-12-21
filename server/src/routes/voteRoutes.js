import express from 'express';
import { devAuth } from '../middleware/devAuth.js'
import { votePost } from '../controllers/voteController.js'

const router = express.Router();

router.post('/posts/:id/vote', devAuth, votePost);

export default router;