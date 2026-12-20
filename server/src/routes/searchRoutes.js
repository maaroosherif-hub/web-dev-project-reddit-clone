import express from 'express';
import {
    searchSuggestions,
    searchCommunities
} from '../controllers/searchController.js';

const router = express.Router();

router.get('/suggestions', searchSuggestions);
router.get('/communities', searchCommunities);

export default router;