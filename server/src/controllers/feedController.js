import Post from '../models/Post.js';
import { attachUserVotes } from '../utils/attachUserVotes.js';

// GET /api/feed?sort=new|top&page=1&limit=10
export async function getFeed(req, res , next) {
    try {
        const sort = req.query.sort === 'top' ? 'top' : 'new';
        const page = Math.max(parseInt(req.query.page) || 1,1);
        const limit = Math.min(parseInt(req.query.limit) || 10, 50);
        const filter = { isDeleted: { $ne: true }, isRemoved: { $ne: true } };

        const sortOrder =
        sort === 'top'
        ? { score: -1, createdAt: -1, _id: -1 }
        : { createdAt: -1, _id: -1 };

        const posts = await Post.find(filter)
        .sort(sortOrder)
        .skip((page - 1) * limit)
        .limit(limit);
            const plainPosts = posts.map((post) => post.toJSON());
    const withVotes = await attachUserVotes(plainPosts, req.user?.id);

    res.json({ posts: withVotes, page, limit, hasMore: posts.length === limit });

    }
    catch (err) {
        next(err);
    }
}