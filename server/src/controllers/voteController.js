import mongoose from '../config/mongoose.js';
import Vote from '../models/Vote.js';
import { httpError } from '../utils/httpError.js'


// POST /api/posts/:id/vote  body: { value: 1 | -1 | 0 }   (0 = remove my vote)

export async function votePost(req, res, next) {
    try {
        const postId = req.params.id;
        const { value } = req.body;
        const userId = req.user.id;
        if (!mongoose.isValidObjectId(postId)) throw httpError(400, 'Invalid id')
        if (![1, -1, 0].includes(value)) throw httpError(400, 'value must be 1,-1 or 0');

    } 
    
    catch (err) {
        next(err);
    }
}