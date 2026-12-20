import express from 'express';
import { searchSuggestions } from '../controllers/searchController.js';

const router = express.Router();

router.get('/suggestions', searchSuggestions);

export default router;