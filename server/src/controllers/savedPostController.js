import Post from '../models/Post.js';
import SavedPost from '../models/SavedPost.js';
import { httpError } from '../utils/httpError.js';
import { toPostListItem } from '../utils/postListItem.js';
import { attachUserVotes } from '../utils/attachUserVotes.js';

const POSTS_PER_PAGE = 10;

// GET /api/saved?page=1   my saved posts, the last one I saved first
export async function getSavedPosts(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);

    // Ask for one extra: if it comes back, there is another page.
    const saved = await SavedPost.find({ user: req.user.id })
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * POSTS_PER_PAGE)
      .limit(POSTS_PER_PAGE + 1)
      .populate({
        path: 'post',
        populate: [
          { path: 'community', select: 'name iconUrl' },
          { path: 'author', select: 'username' },
        ],
      });

    // Deleted and removed posts are left out, like in the community list.
    // So a page can have fewer than 10, but the next page is still right.
    const posts = saved
      .slice(0, POSTS_PER_PAGE)
      .map((s) => s.post)
      .filter((post) => post && post.community && !post.isDeleted && !post.isRemoved)
      .map((post) => ({ ...toPostListItem(post, post.community), isSaved: true }));

    res.json({ posts: await attachUserVotes(posts, req.user.id), page, hasMore: saved.length > POSTS_PER_PAGE });
  } catch (err) {
    next(err);
  }
}

// GET /api/saved/:postId   did I save this post?
export async function getSavedState(req, res, next) {
  try {
    const isSaved = await SavedPost.exists({ user: req.user.id, post: req.params.postId });
    res.json({ isSaved: Boolean(isSaved) });
  } catch (err) {
    next(err);
  }
}

// PUT /api/saved/:postId   save a post. Saving it twice is fine.
export async function savePost(req, res, next) {
  try {
    const post = await Post.findById(req.params.postId);
    if (!post || post.isDeleted || post.isRemoved) throw httpError(404, 'Post not found');

    try {
      await SavedPost.create({ user: req.user.id, post: post.id });
    } catch (err) {
      // 11000 = already saved, nothing to change.
      if (err.code !== 11000) throw err;
    }

    res.json({ isSaved: true });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/saved/:postId   unsave. Works even if the post was deleted since.
export async function unsavePost(req, res, next) {
  try {
    await SavedPost.deleteOne({ user: req.user.id, post: req.params.postId });
    res.json({ isSaved: false });
  } catch (err) {
    next(err);
  }
}
