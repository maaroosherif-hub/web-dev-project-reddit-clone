import express from 'express';
import {
    searchSuggestions,
    searchCommunities,
    searchPosts,
    searchUsers
} from '../controllers/searchController.js';

const router = express.Router();

router.get('/suggestions', searchSuggestions);
router.get('/communities', searchCommunities);
router.get('/posts', searchPosts);
router.get('/users', searchUsers);

export default router;