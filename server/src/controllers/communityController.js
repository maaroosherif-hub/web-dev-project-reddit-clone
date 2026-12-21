import mongoose from 'mongoose';
import Community from '../models/Community.js';
import Membership from '../models/Membership.js';
import Ban from '../models/Ban.js';
import Post from '../models/Post.js';
import { httpError } from '../utils/httpError.js';
import { isModerator, isBanned } from '../utils/moderation.js';

const POSTS_PER_PAGE = 10;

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

// GET /api/communities/:name
export async function getCommunity(req, res, next) {
  try {
    const community = await findByName(req.params.name);
    const isMember = await Membership.exists({ user: req.user.id, community: community.id });

    res.json({
      ...community.toJSON(),
      isMember: Boolean(isMember),
      isModerator: isModerator(req.user.id, community),
      isBanned: await isBanned(req.user.id, community.id),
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

// GET /api/communities/:name/posts?page=1   newest first
export async function getCommunityPosts(req, res, next) {
  try {
    const community = await findByName(req.params.name);
    const page = Math.max(parseInt(req.query.page) || 1, 1);

    // Ask for one extra post: if it comes back, there is another page.
    const found = await Post.find({ community: community.id, isDeleted: false, isRemoved: false })
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * POSTS_PER_PAGE)
      .limit(POSTS_PER_PAGE + 1);

    // Same shape as one post from /api/posts/:id, so PostCard can show it.
    const posts = found.slice(0, POSTS_PER_PAGE).map((post) => ({
      id: post.id,
      type: post.type,
      title: post.title,
      body: post.body,
      imageUrl: post.imageUrl,
      url: post.url,
      linkPreview: post.linkPreview ?? null,
      community: { id: community.id, name: community.name, iconUrl: community.iconUrl },
      author: { id: post.author.toString(), username: null }, // no User model yet
      score: post.score,
      commentCount: post.commentCount,
      isEdited: post.isEdited,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
    }));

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

// GET /api/communities/:name/members
export async function getMembers(req, res, next) {
  try {
    const community = await findByName(req.params.name);
    const memberships = await Membership.find({ community: community.id }).sort({ createdAt: 1 });

    // No User model yet, so we send user ids. Later: populate('user', 'username avatarUrl').
    res.json(
      memberships.map((m) => ({
        id: m.user.toString(),
        joinedAt: m.createdAt,
        isModerator: isModerator(m.user, community),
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

    const bans = await Ban.find({ community: community.id }).sort({ createdAt: -1 });
    res.json(bans.map((b) => ({ id: b.user.toString(), reason: b.reason, bannedAt: b.createdAt })));
  } catch (err) {
    next(err);
  }
}

// POST /api/communities/:name/bans   body: { userId, reason }   moderator only
export async function banUser(req, res, next) {
  try {
    let community = await findByName(req.params.name);
    requireModerator(req.user.id, community);

    const { userId, reason } = req.body;
    if (!mongoose.isValidObjectId(userId)) throw httpError(400, 'Invalid user id');
    if (isModerator(userId, community)) throw httpError(400, "You can't ban the moderator");

    try {
      await Ban.create({ user: userId, community: community.id, reason, bannedBy: req.user.id });
    } catch (err) {
      if (err.code === 11000) throw httpError(409, 'This user is already banned');
      throw err;
    }

    // A banned user stops being a member. Only lower the count if they really were one.
    const result = await Membership.deleteOne({ user: userId, community: community.id });
    if (result.deletedCount === 1) {
      community = await Community.findByIdAndUpdate(
        community.id,
        { $inc: { memberCount: -1 } },
        { new: true }
      );
    }

    res.status(201).json({ id: userId, memberCount: community.memberCount });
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
