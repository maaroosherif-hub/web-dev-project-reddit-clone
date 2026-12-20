import Post from '../models/Post.js';
import Community from '../models/Community.js';
import { httpError } from '../utils/httpError.js';
import { canModerate, isBanned } from '../utils/moderation.js';

// Turns a post from the database into the shape the website expects.
// userId = who is asking, so we can tell them what THEY may do with it.
async function toPostResponse(post, userId) {
  const isAuthor = post.author.toString() === userId.toString();

  return {
    id: post.id,
    type: post.type,
    title: post.title,
    body: post.body,
    imageUrl: post.imageUrl,
    url: post.url,
    linkPreview: post.linkPreview ?? null,
    community: {
      id: post.community.id,
      name: post.community.name,
      iconUrl: post.community.iconUrl,
    },
    // Team 2's User model will fill in the username; until then only the id.
    author: { id: post.author.toString(), username: null },
    score: post.score,
    commentCount: post.commentCount,
    isEdited: post.isEdited,
    isDeleted: post.isDeleted,
    isRemoved: post.isRemoved,
    // What the person asking may do (used for the buttons in slice 2).
    // The server checks again on every action: these only show/hide buttons.
    canEdit: isAuthor,
    // TEMPORARY until Team 2's login: tells the page who the server thinks you are.
    viewerId: userId.toString(),
    canModerate: await canModerate(userId, post.community),
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  };
}

// POST /api/posts   body: { community: 'webdev', title, body }
export async function createPost(req, res, next) {
  try {
    const { community: communityName, title, body, type = 'text' } = req.body;

    // Slice 1 builds text posts only. Image (slice 3) and link (slice 4) come later.
    if (type !== 'text') throw httpError(400, 'Only text posts are supported for now');
    if (!communityName) throw httpError(400, 'Pick a community');

    const community = await Community.findOne({ name: String(communityName).toLowerCase() });
    if (!community) throw httpError(404, 'Community not found');

    if (await isBanned(req.user.id, community.id)) {
      throw httpError(403, 'You are banned from this community');
    }

    // The author comes from the login, NEVER from the form:
    // otherwise anyone could post "as" someone else.
    const post = await Post.create({
      type: 'text',
      title,
      body,
      community: community.id,
      author: req.user.id,
    });

    // Fill in the community's name and icon for the answer.
    await post.populate('community', 'name iconUrl creator');
    res.status(201).json(await toPostResponse(post, req.user.id));
  } catch (err) {
    next(err); // validation errors (missing title...) become 400 in app.js
  }
}

// GET /api/posts/:id
export async function getPost(req, res, next) {
  try {
    // An id that isn't a valid MongoDB id becomes a 400 in app.js (CastError).
    const post = await Post.findById(req.params.id).populate('community', 'name iconUrl creator');
    if (!post) throw httpError(404, 'Post not found');

    res.json(await toPostResponse(post, req.user.id));
  } catch (err) {
    next(err);
  }
}
