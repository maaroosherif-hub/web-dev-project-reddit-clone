import Post from '../models/Post.js';
import Community from '../models/Community.js';
import { httpError } from '../utils/httpError.js';
import { canModerate, isBanned } from '../utils/moderation.js';
import { detectImageType } from '../middleware/uploadImage.js';
import { deleteImage, isCloudinaryReady, uploadImage } from '../config/cloudinary.js';
import { cleanLinkUrl } from '../utils/linkUrl.js';
import { attachUserVotes } from '../utils/attachUserVotes.js';

// Turns a post from the database into the shape the website expects.
// userId = who is asking, so we can tell them what THEY may do with it.
// userId is null for a guest (not logged in).
// post.author must be populated with the username (see createPost and getPost).
export async function toPostResponse(post, userId) {
  // populate() turns post.author from an id into { id, username }.
  // If that account no longer exists, populate() gives null.
  const author = post.author ? { id: post.author.id, username: post.author.username } : null;
  // A guest is never the author.
  const isAuthor = Boolean(userId) && author?.id === userId.toString();

  // Soft delete: the post stays in the database (evidence, comments stay attached),
  // but nobody gets its content back, not even through Postman.
  const isGone = post.isDeleted || post.isRemoved;
  let shownTitle = post.title;
  if (post.isDeleted) shownTitle = '[deleted]';
  else if (post.isRemoved) shownTitle = '[removed by moderators]';

  return {
    id: post.id,
    type: post.type,
    title: shownTitle,
    body: isGone ? '' : post.body,
    imageUrl: isGone ? null : post.imageUrl,
    url: isGone ? null : post.url,
    linkPreview: isGone ? null : (post.linkPreview ?? null),
    community: {
      id: post.community.id,
      name: post.community.name,
      iconUrl: post.community.iconUrl,
    },
    // Like Reddit, a deleted post also hides WHO wrote it. A removed post keeps the name.
    // null id = hidden or the account is gone; PostCard shows "[deleted]".
    author: post.isDeleted || !author ? { id: null, username: null } : author,
    score: post.score,
    commentCount: post.commentCount,
    isEdited: post.isEdited,
    isDeleted: post.isDeleted,
    isRemoved: post.isRemoved,
    // What the person asking may do (used for the buttons in slice 2).
    // The server checks again on every action: these only show/hide buttons.
    canEdit: isAuthor && !isGone,
    // The author can still delete a removed post, but not delete it twice.
    canDelete: isAuthor && !post.isDeleted,
    canModerate: await canModerate(userId, post.community),
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  };
}

// POST /api/posts
//   Text post:  JSON      { community: 'webdev', title, body }
//   Link post:  JSON      { type: 'link', community, title, url }
//   Image post: form-data { type: 'image', community, title, body?, image: <file> }
//               (uploadPostImage in the route has already put the file in req.file)
export async function createPost(req, res, next) {
  try {
    const post = await saveNewPost(req.user.id, req.body ?? {}, req.file);
    res.status(201).json(await toPostResponse(post, req.user.id));
  } catch (err) {
    next(err); // validation errors (missing title...) become 400 in app.js
  }
}

// Checks everything and saves a new post. Used by createPost, and by publishDraft
// (draftController.js), so a published draft goes through EXACTLY the same rules.
// Throws an httpError (400/403/404/503) if something is wrong.
// Returns the saved post with its community and author filled in.
export async function saveNewPost(userId, fields, file) {
  const { community: communityName, title, body, url, type = 'text' } = fields;

  if (!['text', 'image', 'link'].includes(type)) {
    throw httpError(400, 'Type must be text, image or link');
  }
  if (type !== 'image' && file) throw httpError(400, 'Only image posts can have an image');

  // Link posts: the link IS the post (like Reddit, no text under it).
  let linkUrl = '';
  if (type === 'link') {
    if (body && String(body).trim()) throw httpError(400, 'Link posts cannot have text');
    linkUrl = cleanLinkUrl(url); // 400 if it isn't a safe http(s) link
  }
  if (!communityName) throw httpError(400, 'Pick a community');

  const community = await Community.findOne({ name: String(communityName).toLowerCase() });
  if (!community) throw httpError(404, 'Community not found');

  if (await isBanned(userId, community.id)) {
    throw httpError(403, 'You are banned from this community');
  }

  // The author comes from the login, NEVER from the form:
  // otherwise anyone could post "as" someone else.
  const post = new Post({
    type,
    title,
    body: type === 'link' ? '' : body,
    url: linkUrl,
    community: community.id,
    author: userId,
  });

  // Check every rule (title required, lengths...) BEFORE uploading anything,
  // so a bad form never leaves an image in Cloudinary.
  await post.validate();

  if (type === 'image') {
    if (!file) throw httpError(400, 'Choose an image');
    // The browser's label (image/png...) can lie: check the file's real first bytes.
    if (!detectImageType(file.buffer)) {
      throw httpError(400, 'That file is not a real JPG, PNG, GIF or WebP image');
    }
    if (!isCloudinaryReady()) {
      throw httpError(503, 'Image uploads are not set up on this server (CLOUDINARY_URL)');
    }

    const image = await uploadImage(file.buffer);
    post.imageUrl = image.url;
    post.imagePublicId = image.publicId;
  }

  try {
    await post.save();
  } catch (err) {
    // Two systems, two steps: the image is in Cloudinary but the post didn't save.
    // Delete the image again so it isn't left behind with no post (an "orphan").
    await deleteImage(post.imagePublicId).catch(() => {});
    throw err;
  }

  // Fill in the community's name and icon, and the author's username, for the answer.
  // Only 'username' from the author: never send their email.
  await post.populate('community', 'name iconUrl creator');
  await post.populate('author', 'username');
  return post;
}

// GET /api/posts/:id
export async function getPost(req, res, next) {
  try {
    // An id that isn't a valid MongoDB id becomes a 400 in app.js (CastError).
    const post = await Post.findById(req.params.id)
      .populate('community', 'name iconUrl creator')
      .populate('author', 'username'); // only the username, never the email
    if (!post) throw httpError(404, 'Post not found');

    // req.user is null for a guest (optionalAuth), so ?. avoids a crash.
    // attachUserVotes adds userVote (1, -1 or null) for the vote buttons.
    const [withVote] = await attachUserVotes([await toPostResponse(post, req.user?.id)], req.user?.id);
    res.json(withVote);
  } catch (err) {
    next(err);
  }
}

// PATCH /api/posts/:id   body: { body: 'the new text' }
// Only the author, only the body (like Reddit, the title can't change after people reply).
export async function updatePost(req, res, next) {
  try {
    const post = await Post.findById(req.params.id)
      .populate('community', 'name iconUrl creator')
      .populate('author', 'username');
    if (!post) throw httpError(404, 'Post not found');

    // The real lock: hiding the Edit button is only for looks.
    if (post.author?.id !== req.user.id) {
      throw httpError(403, 'You can only edit your own posts');
    }
    if (post.isDeleted || post.isRemoved) {
      throw httpError(400, "This post can't be edited");
    }
    // Text and image posts can change their text. The image itself, like the title, can't.
    if (post.type !== 'text' && post.type !== 'image') {
      throw httpError(400, "This post's text can't be edited");
    }
    if (req.body?.title !== undefined) {
      throw httpError(400, "The title can't be changed");
    }

    const { body } = req.body ?? {};
    if (typeof body !== 'string') throw httpError(400, 'Send the new text in "body"');

    // Only mark it "edited" if the text really changed.
    if (body !== post.body) {
      post.body = body;
      post.isEdited = true;
      await post.save(); // the model's rules run again here (e.g. body at most 40000 characters)
    }

    res.json(await toPostResponse(post, req.user.id));
  } catch (err) {
    next(err);
  }
}

// DELETE /api/posts/:id
// Soft delete: we only set isDeleted. The post stays in the database, so its comments
// keep their discussion and moderators keep a record. toPostResponse hides its content.
export async function deletePost(req, res, next) {
  try {
    const post = await Post.findById(req.params.id)
      .populate('community', 'name iconUrl creator')
      .populate('author', 'username');
    if (!post) throw httpError(404, 'Post not found');

    if (post.author?.id !== req.user.id) {
      throw httpError(403, 'You can only delete your own posts');
    }
    if (post.isDeleted) throw httpError(400, 'This post is already deleted');

    post.isDeleted = true;
    await post.save();

    res.json(await toPostResponse(post, req.user.id));
  } catch (err) {
    next(err);
  }
}
