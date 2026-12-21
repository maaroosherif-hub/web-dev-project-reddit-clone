import bcrypt from 'bcrypt';
import User from '../models/User.js';
import Post from '../models/Post.js';
import Comment from '../models/Comment.js';
import { httpError } from '../utils/httpError.js';
import { toPostListItem } from '../utils/postListItem.js';
import { attachUserVotes } from '../utils/attachUserVotes.js';
import { checkPassword } from '../utils/validation.js';

const ITEMS_PER_PAGE = 10;

// What ANYONE may see about a user. Never the email, never the password hash.
function toPublicProfile(user) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt, // the "cake day"
  };
}

// /api/users/Marwan and /api/users/marwan are the same person (names are stored in lowercase).
async function findUserOr404(username) {
  const user = await User.findOne({ username: String(username).toLowerCase() });
  if (!user) throw httpError(404, 'User not found');
  return user;
}

// ?page=2 → 2. Anything odd (missing, 0, "abc") → 1.
function readPage(query) {
  return Math.max(parseInt(query.page) || 1, 1);
}

// Only what's still visible: the author's deleted posts and comments,
// and the ones a moderator removed, don't show on the profile.
const visible = { isDeleted: false, isRemoved: false };

// GET /api/users/:username   (optionalAuth: works logged out too)
// → { id, username, displayName, bio, avatarUrl, createdAt, postCount, commentCount, isMe }
export async function getProfile(req, res, next) {
  try {
    const user = await findUserOr404(req.params.username);

    // Two counts at the same time: Promise.all waits for both.
    const [postCount, commentCount] = await Promise.all([
      Post.countDocuments({ author: user.id, ...visible }),
      Comment.countDocuments({ author: user.id, ...visible }),
    ]);

    res.json({
      ...toPublicProfile(user),
      postCount,
      commentCount,
      // isMe tells the page to show "Edit profile". The server still checks
      // the token on every change: this only decides which buttons to draw.
      isMe: req.user?.id === user.id,
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/users/:username/posts?page=1   → { posts, page, hasMore }, newest first
// Each post has the same shape as in a community list, so PostCard can show it.
export async function getUserPosts(req, res, next) {
  try {
    const user = await findUserOr404(req.params.username);
    const page = readPage(req.query);

    // Ask for one extra: if it comes back, there is another page.
    // The index { author: 1, createdAt: -1 } in Post.js makes this fast.
    const found = await Post.find({ author: user.id, ...visible })
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * ITEMS_PER_PAGE)
      .limit(ITEMS_PER_PAGE + 1)
      .populate('community', 'name iconUrl');

    const posts = found
      .slice(0, ITEMS_PER_PAGE)
      .filter((post) => post.community) // its community was deleted → skip it
      .map((post) => {
        const item = toPostListItem(post, post.community);
        // toPostListItem doesn't know usernames yet, but we do: it's this user.
        item.author = { id: user.id, username: user.username };
        return item;
      });

    // userVote for the vote buttons (null for a guest).
    res.json({ posts: await attachUserVotes(posts, req.user?.id), page, hasMore: found.length > ITEMS_PER_PAGE });
  } catch (err) {
    next(err);
  }
}

// GET /api/users/:username/comments?page=1   → { comments, page, hasMore }, newest first
// A comment: { id, body, score, isEdited, createdAt, post: { id, title, communityName } }
export async function getUserComments(req, res, next) {
  try {
    const user = await findUserOr404(req.params.username);
    const page = readPage(req.query);

    // populate fills in the post each comment belongs to, and that post's community,
    // so the page can say "on <post title> in r/<community>".
    const found = await Comment.find({ author: user.id, ...visible })
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * ITEMS_PER_PAGE)
      .limit(ITEMS_PER_PAGE + 1)
      .populate({
        path: 'postId',
        select: 'title community isDeleted isRemoved',
        populate: { path: 'community', select: 'name' },
      });

    const comments = found
      .slice(0, ITEMS_PER_PAGE)
      .filter((comment) => comment.postId?.community) // the post or community is gone → skip
      .map((comment) => {
        const post = comment.postId;
        const postGone = post.isDeleted || post.isRemoved;
        return {
          id: comment.id,
          body: comment.body,
          score: comment.upvotes - comment.downvotes,
          isEdited: comment.isEdited,
          createdAt: comment.createdAt,
          post: {
            id: post.id,
            title: postGone ? '[deleted post]' : post.title,
            communityName: post.community.name,
          },
        };
      });

    res.json({ comments, page, hasMore: found.length > ITEMS_PER_PAGE });
  } catch (err) {
    next(err);
  }
}

// The only profile fields a user may change. Anything else in the body
// (username, email, passwordHash, _id...) is ignored. This list is the "whitelist".
const EDITABLE_FIELDS = ['displayName', 'bio', 'avatarUrl'];

// PATCH /api/users/me   (requireAuth)   body: { displayName?, bio?, avatarUrl? }
// → { user } with the changes saved
export async function updateMe(req, res, next) {
  try {
    // The id comes from the token, NEVER from the URL or the body:
    // that's what stops you from editing someone else's profile.
    const user = await User.findById(req.user.id);
    if (!user) throw httpError(401, 'You need to log in');

    for (const field of EDITABLE_FIELDS) {
      const value = req.body?.[field];
      if (value === undefined) continue; // not sent → leave it as it is
      if (typeof value !== 'string') throw httpError(400, `${field} must be text`);
      user[field] = value;
    }

    // A picture link must be a normal web address (or empty = no picture).
    // This stops links like "javascript:..." from being saved.
    user.avatarUrl = user.avatarUrl.trim();
    if (user.avatarUrl && !/^https?:\/\/\S+$/i.test(user.avatarUrl)) {
      throw httpError(400, 'The picture link must start with http:// or https://');
    }

    // save() runs the rules from User.js (maxlength...). A broken rule becomes a 400 in app.js.
    await user.save();
    res.json({ user }); // toJSON in User.js removes the hash; your own email stays
  } catch (err) {
    next(err);
  }
}

// PATCH /api/users/me/password   (requireAuth)   body: { currentPassword, newPassword }
// → { message: 'Password changed' }
export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body ?? {};
    if (!currentPassword || !newPassword) {
      throw httpError(400, 'Enter your current password and a new password');
    }

    const user = await User.findById(req.user.id).select('+passwordHash');
    if (!user) throw httpError(401, 'You need to log in');

    // Proves it's really you, not someone who found your laptop open.
    // 400, not 401: the website logs you out on a 401, and a typo shouldn't do that.
    const ok = await bcrypt.compare(String(currentPassword), user.passwordHash);
    if (!ok) throw httpError(400, 'Your current password is wrong');

    const problem = checkPassword(newPassword);
    if (problem) throw httpError(400, problem);
    if (newPassword === currentPassword) {
      throw httpError(400, 'Your new password must be different from the current one');
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();
    res.json({ message: 'Password changed' });
  } catch (err) {
    next(err);
  }
}
