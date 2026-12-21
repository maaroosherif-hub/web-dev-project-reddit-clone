import express from 'express';
import { optionalAuth } from '../middleware/auth.js';
import {
    searchSuggestions,
    searchCommunities,
    searchPosts,
    searchUsers,
    searchMedia,
    searchComments
} from '../controllers/searchController.js';

const router = express.Router();

router.get('/suggestions', searchSuggestions);
router.get('/communities', searchCommunities);
router.get('/posts', optionalAuth, searchPosts); // optionalAuth: to send your votes
router.get('/users', searchUsers);
router.get('/media', optionalAuth, searchMedia);
router.get('/comments', searchComments);

export default router;