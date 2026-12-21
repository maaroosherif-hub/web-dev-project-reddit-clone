import Post from '../models/Post.js';
import Membership from '../models/Membership.js';
import { toPostListItem } from '../utils/postListItem.js';
import { attachUserVotes } from '../utils/attachUserVotes.js';

// GET /api/feed?sort=new|top&range=day|week|month|year|all&page=1
export async function getFeed(req, res, next) {
  try {
    const sort = req.query.sort === 'top' ? 'top' : 'new';
    // How many days back each range goes. Anything else = all time.
    const DAYS = { day: 1, week: 7, month: 30, year: 365 };
    const range = DAYS[req.query.range] ? req.query.range : 'all';
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = 10;

    const filter = { isDeleted: { $ne: true }, isRemoved: { $ne: true } };

    // Only posts from communities the user joined (if they joined any)
    if (req.user) {
      const memberships = await Membership.find({ user: req.user.id });
      if (memberships.length > 0) {
        filter.community = { $in: memberships.map((m) => m.community) };
      }
    }

    // Top can be limited to the last day, week, month or year
    if (sort === 'top' && range !== 'all') {
      filter.createdAt = { $gte: new Date(Date.now() - DAYS[range] * 24 * 60 * 60 * 1000) };
    }

    const order = sort === 'top' ? { score: -1, _id: -1 } : { createdAt: -1, _id: -1 };

    // Ask for one extra post: if it exists, there is a next page
    const found = await Post.find(filter)
      .sort(order)
      .skip((page - 1) * limit)
      .limit(limit + 1)
      .populate('community', 'name iconUrl')
      .populate('author', 'username');

    const hasMore = found.length > limit;
    const posts = found
  .slice(0, limit)
  .filter((post) => post.community)
  .map((post) => toPostListItem(post, post.community));
    const withVotes = await attachUserVotes(posts, req.user?.id);

    res.json({ posts: withVotes, page, hasMore });
  } catch (err) {
    next(err);
  }
}