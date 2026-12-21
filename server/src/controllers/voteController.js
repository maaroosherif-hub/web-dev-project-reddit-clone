import mongoose from '../config/mongoose.js';
import Vote from '../models/Vote.js';
import { httpError } from '../utils/httpError.js'
import Post from '../models/Post.js';
import { notifyUpvote } from '../utils/notify.js';


// Saves the new vote and returns the vote as it was BEFORE (or null if there was none).
// If two first-time votes race each other, one insert loses with error 11000, so we retry.

async function saveVote(userId, postId, value) {
    for (let attempt=0; attempt < 3; attempt++) {
        try {
            return await Vote.findOneAndUpdate(
                { user: userId, post: postId },
                { $set: { value } },
                { upsert: true, new: false }
            );
        } catch (err) {
            if (err.code !== 11000) throw err;
        }
    }
    throw httpError(409, 'Too many votes at once, try again');
}



// POST /api/posts/:id/vote  body: { value: 1 | -1 | 0 }   (0 = remove my vote)

export async function votePost(req, res, next) {
    try {
        const postId = req.params.id;
        const { value } = req.body;
        const userId = req.user.id;
        if (!mongoose.isValidObjectId(postId)) throw httpError(400, 'Invalid id')
        if (![1, -1, 0].includes(value)) throw httpError(400, 'value must be 1,-1 or 0');
            const post = await Post.findById(postId).select('isDeleted isRemoved author community');
        if (!post || post.isDeleted || post.isRemoved) throw httpError(404, 'Post not found');
            const previous = value === 0
            ? await Vote.findOneAndDelete({ user: userId, post: postId })
            : await saveVote(userId, postId, value);
        const oldValue = previous ? previous.value : 0;
        const delta = value - oldValue;
        const updated = await Post.findByIdAndUpdate(
        postId,
        { $inc: { score: delta } },
        { new: true }
        ).select('score');
        res.json({ id: postId, score: updated.score, userVote: value === 0 ? null : value });
        // A NEW upvote tells the author (switching or removing a vote doesn't).
        if (value === 1 && oldValue !== 1) notifyUpvote({ post, actor: userId });
    } 
    
    catch (err) {
        next(err);
    }
}