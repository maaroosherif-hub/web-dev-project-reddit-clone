import express from 'express';
import {
    searchSuggestions,
    searchCommunities,
    searchPosts,
    searchUsers,
    searchMedia
} from '../controllers/searchController.js';

const router = express.Router();

router.get('/suggestions', searchSuggestions);
router.get('/communities', searchCommunities);
router.get('/posts', searchPosts);
router.get('/users', searchUsers);
router.get('/media', searchMedia);

export default router;