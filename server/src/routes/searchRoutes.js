import express from 'express';
import {
    searchSuggestions,
    searchCommunities,
    searchPosts
} from '../controllers/searchController.js';

const router = express.Router();

router.get('/suggestions', searchSuggestions);
router.get('/communities', searchCommunities);
router.get('/posts', searchPosts);

export default router;