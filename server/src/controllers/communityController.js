import mongoose from 'mongoose';
import Community from '../models/Community.js';
import Membership from '../models/Membership.js';
import Ban from '../models/Ban.js';
import Post from '../models/Post.js';
import User from '../models/User.js';
import SavedPost from '../models/SavedPost.js';
import { httpError } from '../utils/httpError.js';
import { isModerator, isBanned } from '../utils/moderation.js';
import { toPostListItem } from '../utils/postListItem.js';
import { notify } from '../utils/notify.js';
import { attachUserVotes } from '../utils/attachUserVotes.js';

const POSTS_PER_PAGE = 10;

// What we show about a user in the members and bans lists.
const USER_FIELDS = 'username avatarUrl';

// A populated user → { id, username, avatarUrl }. If the account was deleted, user is null:
// we still send the id we stored so the moderator can unban it.
function userSummary(user, storedId) {
  return user
    ? { id: user.id, username: user.username, avatarUrl: user.avatarUrl }
    : { id: storedId.toString(), username: '[deleted]', avatarUrl: '' };
}

async function findByName(name) {
  const community = await Community.findOne({ name: name.toLowerCase() });
  if (!community) throw httpError(404, 'Community not found');
  return community;
}

// Stops the request unless the user is the community's moderator.
function requireModerator(userId, community) {
  if (!isModerator(userId, community)) throw httpError(403, 'Only moderators can do that');
}

// POST /api/communities   body: { name, description, iconUrl, bannerUrl }
export async function createCommunity(req, res, next) {
  try {
    const { name, description, iconUrl, bannerUrl } = req.body;

    const community = await Community.create({
      name,
      description,
      iconUrl,
      bannerUrl,
      creator: req.user.id,
      memberCount: 1,
    });

    // The creator joins their own community automatically.
    await Membership.create({ user: req.user.id, community: community.id });

    res.status(201).json({ ...community.toJSON(), isMember: true, isModerator: true, isBanned: false });
  } catch (err) {
    // 11000 = MongoDB's "duplicate key" error, from the unique index on name.
    if (err.code === 11000) return next(httpError(409, 'That community name is taken'));
    next(err);
  }
}

// GET /api/communities/mine   the communities I joined, for the sidebar
export async function getMyCommunities(req, res, next) {
  try {
    const memberships = await Membership.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .populate('community', 'name iconUrl');

    // filter(Boolean) skips memberships whose community was deleted.
    res.json(memberships.map((m) => m.community).filter(Boolean));
  } catch (err) {
    next(err);
  }
}

// GET /api/communities/:name   guests can read it too
export async function getCommunity(req, res, next) {
  try {
    const community = await findByName(req.params.name);
    const userId = req.user?.id; // undefined for a guest
    const isMember = userId && (await Membership.exists({ user: userId, community: community.id }));

    res.json({
      ...community.toJSON(),
      isMember: Boolean(isMember),
      isModerator: isModerator(userId, community),
      isBanned: await isBanned(userId, community.id),
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/communities/:name/join
export async function joinCommunity(req, res, next) {
  try {
    let community = await findByName(req.params.name);

    if (await isBanned(req.user.id, community.id)) {
      throw httpError(403, `You are banned from r/${community.name}`);
    }

    try {
      await Membership.create({ user: req.user.id, community: community.id });

      // $inc changes the number inside the database in one step,
      // so two people joining at the same moment can't overwrite each other.
      community = await Community.findByIdAndUpdate(
        community.id,
        { $inc: { memberCount: 1 } },
        { new: true }
      );
    } catch (err) {
      // Already a member: nothing to change, just send the current state.
      if (err.code !== 11000) throw err;
    }

    res.json({ memberCount: community.memberCount, isMember: true });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/communities/:name/join
export async function leaveCommunity(req, res, next) {
  try {
    let community = await findByName(req.params.name);

    if (isModerator(req.user.id, community)) {
      throw httpError(400, "Moderators can't leave their own community");
    }

    const result = await Membership.deleteOne({ user: req.user.id, community: community.id });

    // Only lower the count if a membership was really removed.
    if (result.deletedCount === 1) {
      community = await Community.findByIdAndUpdate(
        community.id,
        { $inc: { memberCount: -1 } },
        { new: true }
      );
    }

    res.json({ memberCount: community.memberCount, isMember: false });
  } catch (err) {
    next(err);
  }
}

// GET /api/communities/:name/posts?page=1   newest first, guests can read it too
export async function getCommunityPosts(req, res, next) {
  try {
    const community = await findByName(req.params.name);
    const page = Math.max(parseInt(req.query.page) || 1, 1);

    // Ask for one extra post: if it comes back, there is another page.
    const found = await Post.find({ community: community.id, isDeleted: false, isRemoved: false })
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * POSTS_PER_PAGE)
      .limit(POSTS_PER_PAGE + 1)
      .populate('author', 'username');

    const pagePosts = found.slice(0, POSTS_PER_PAGE);

    // Which of these posts did I save? One query for the whole page. A guest saved nothing.
    const saved = req.user
      ? await SavedPost.find({ user: req.user.id, post: { $in: pagePosts.map((p) => p.id) } })
      : [];
    const savedIds = new Set(saved.map((s) => s.post.toString()));

    const posts = await attachUserVotes(
      pagePosts.map((post) => ({ ...toPostListItem(post, community), isSaved: savedIds.has(post.id) })),
      req.user?.id
    );

    res.json({ posts, page, hasMore: found.length > POSTS_PER_PAGE });
  } catch (err) {
    next(err);
  }
}

// ---------------- Moderator tools ----------------

// POST /api/communities/:name/posts/:postId/remove   moderator only
export async function removeCommunityPost(req, res, next) {
  try {
    const community = await findByName(req.params.name);
    requireModerator(req.user.id, community);

    // Searching by community too, so a moderator can't remove another community's post.
    const post = await Post.findOneAndUpdate(
      { _id: req.params.postId, community: community.id },
      { isRemoved: true }
    );
    if (!post) throw httpError(404, 'Post not found');

    res.json({ id: post.id, isRemoved: true });
    if (!post.isRemoved) {
      // post is the version from before the update, so this only runs the first time.
      notify({ user: post.author, type: 'post_removed', actor: req.user.id, post: post._id, community: community.id });
    }
  } catch (err) {
    next(err);
  }
}

// PATCH /api/communities/:name   body: { description, rules, iconUrl, bannerUrl }   moderator only
export async function updateCommunity(req, res, next) {
  try {
    const community = await findByName(req.params.name);
    requireModerator(req.user.id, community);

    // Only these fields can be changed. The name never changes.
    const { description, rules, iconUrl, bannerUrl } = req.body;
    if (description !== undefined) community.description = description;
    if (rules !== undefined) community.rules = rules;
    if (iconUrl !== undefined) community.iconUrl = iconUrl;
    if (bannerUrl !== undefined) community.bannerUrl = bannerUrl;

    await community.save(); // save() runs the schema rules (maxlength, 15 rules...)

    res.json({ ...community.toJSON(), isMember: true, isModerator: true, isBanned: false });
  } catch (err) {
    next(err);
  }
}

// GET /api/communities/:name/members   guests can read it too
export async function getMembers(req, res, next) {
  try {
    const community = await findByName(req.params.name);
    const memberships = await Membership.find({ community: community.id })
      .sort({ createdAt: 1 })
      .populate('user', USER_FIELDS);

    res.json(
      memberships.map((m) => ({
        // populated('user') = the id we stored, even when the user was deleted.
        ...userSummary(m.user, m.populated('user')),
        joinedAt: m.createdAt,
        isModerator: isModerator(m.populated('user'), community),
      }))
    );
  } catch (err) {
    next(err);
  }
}

// GET /api/communities/:name/bans   moderator only
export async function getBans(req, res, next) {
  try {
    const community = await findByName(req.params.name);
    requireModerator(req.user.id, community);

    const bans = await Ban.find({ community: community.id }).sort({ createdAt: -1 }).populate('user', USER_FIELDS);
    res.json(
      bans.map((b) => ({ ...userSummary(b.user, b.populated('user')), reason: b.reason, bannedAt: b.createdAt }))
    );
  } catch (err) {
    next(err);
  }
}

// POST /api/communities/:name/bans   body: { username, reason } or { userId, reason }   moderator only
// The mod tools page sends a username; the members list sends the id it already has.
export async function banUser(req, res, next) {
  try {
    let community = await findByName(req.params.name);
    requireModerator(req.user.id, community);

    const { username, userId, reason } = req.body;
    let user;
    if (username) {
      user = await User.findOne({ username: String(username).trim().toLowerCase().replace(/^u\//, '') });
    } else {
      if (!mongoose.isValidObjectId(userId)) throw httpError(400, 'Invalid user id');
      user = await User.findById(userId);
    }
    if (!user) throw httpError(404, 'User not found');
    if (isModerator(user.id, community)) throw httpError(400, "You can't ban the moderator");

    try {
      await Ban.create({ user: user.id, community: community.id, reason, bannedBy: req.user.id });
    } catch (err) {
      if (err.code === 11000) throw httpError(409, 'This user is already banned');
      throw err;
    }

    // A banned user stops being a member. Only lower the count if they really were one.
    const result = await Membership.deleteOne({ user: user.id, community: community.id });
    if (result.deletedCount === 1) {
      community = await Community.findByIdAndUpdate(
        community.id,
        { $inc: { memberCount: -1 } },
        { new: true }
      );
    }

    res.status(201).json({
      ...userSummary(user),
      reason: reason ?? '',
      bannedAt: new Date(),
      memberCount: community.memberCount,
    });
    notify({ user: user.id, type: 'banned', actor: req.user.id, community: community.id });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/communities/:name/bans/:userId   moderator only
export async function unbanUser(req, res, next) {
  try {
    const community = await findByName(req.params.name);
    requireModerator(req.user.id, community);

    const result = await Ban.deleteOne({ user: req.params.userId, community: community.id });
    if (result.deletedCount === 0) throw httpError(404, "This user isn't banned");

    res.json({ id: req.params.userId, isBanned: false });
  } catch (err) {
    next(err);
  }
}
