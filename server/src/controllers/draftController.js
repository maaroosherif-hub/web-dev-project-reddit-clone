import Draft from '../models/Draft.js';
import Community from '../models/Community.js';
import { httpError } from '../utils/httpError.js';
import { saveNewPost, toPostResponse } from './postController.js';

// Most drafts one person can keep (stops someone filling the database).
export const MAX_DRAFTS = 50;

// What the website gets for a draft.
function toDraftResponse(draft) {
  return {
    id: draft.id,
    type: draft.type,
    title: draft.title,
    body: draft.body,
    url: draft.url,
    community: draft.community ? { id: draft.community.id, name: draft.community.name } : null,
    createdAt: draft.createdAt,
    updatedAt: draft.updatedAt,
  };
}

// Finds a draft that belongs to the logged-in user.
// Searching by id AND author in ONE query: someone else's draft is simply "not found".
// We answer 404 (not 403) on purpose, so nobody can even learn that a draft id exists.
async function findMyDraft(req) {
  const draft = await Draft.findOne({ _id: req.params.id, author: req.user.id }).populate(
    'community',
    'name'
  );
  if (!draft) throw httpError(404, 'Draft not found');
  return draft;
}

// Copies the allowed fields from the form into the draft (create and update).
// Only these fields: author is never taken from the form.
async function applyFields(draft, fields) {
  const { type, title, body, url, community } = fields;

  if (type !== undefined) draft.type = type; // the model allows only text or link
  if (title !== undefined) draft.title = String(title);
  if (body !== undefined) draft.body = String(body);
  if (url !== undefined) draft.url = String(url);

  if (community !== undefined) {
    if (!community) {
      draft.community = null; // not chosen yet
    } else {
      const found = await Community.findOne({ name: String(community).toLowerCase() });
      if (!found) throw httpError(404, 'Community not found');
      draft.community = found.id;
    }
  }
  // Link drafts keep no text, like link posts.
  if (draft.type === 'link') draft.body = '';
}

// GET /api/drafts   my drafts, last saved first
export async function listDrafts(req, res, next) {
  try {
    const drafts = await Draft.find({ author: req.user.id })
      .sort({ updatedAt: -1 })
      .populate('community', 'name');
    res.json(drafts.map(toDraftResponse));
  } catch (err) {
    next(err);
  }
}

// GET /api/drafts/:id
export async function getDraft(req, res, next) {
  try {
    res.json(toDraftResponse(await findMyDraft(req)));
  } catch (err) {
    next(err);
  }
}

// POST /api/drafts   { type?, community?, title?, body?, url? }
export async function createDraft(req, res, next) {
  try {
    const count = await Draft.countDocuments({ author: req.user.id });
    if (count >= MAX_DRAFTS) {
      throw httpError(400, `You can keep at most ${MAX_DRAFTS} drafts. Delete some first.`);
    }

    const draft = new Draft({ author: req.user.id });
    await applyFields(draft, req.body ?? {});
    if (!draft.title.trim() && !draft.body.trim() && !draft.url.trim()) {
      throw httpError(400, 'Write something before saving a draft');
    }
    await draft.save(); // length and type rules → 400 in app.js
    await draft.populate('community', 'name');
    res.status(201).json(toDraftResponse(draft));
  } catch (err) {
    next(err);
  }
}

// PATCH /api/drafts/:id   any of { type, community, title, body, url }
export async function updateDraft(req, res, next) {
  try {
    const draft = await findMyDraft(req);
    await applyFields(draft, req.body ?? {});
    await draft.save();
    await draft.populate('community', 'name');
    res.json(toDraftResponse(draft));
  } catch (err) {
    next(err);
  }
}

// DELETE /api/drafts/:id
// A REAL delete, unlike posts (soft delete): a draft was never public, so nobody
// replied to it and there is nothing to keep as evidence.
export async function deleteDraft(req, res, next) {
  try {
    const draft = await findMyDraft(req);
    await draft.deleteOne();
    res.json({ id: draft.id, deleted: true });
  } catch (err) {
    next(err);
  }
}

// POST /api/drafts/:id/publish
// Turns the draft into a real post with the SAME checks as creating a post
// (title required, community exists, not banned, safe link...). If any check fails,
// the draft is kept so nothing is lost. If it works, the draft is deleted.
export async function publishDraft(req, res, next) {
  try {
    const draft = await findMyDraft(req);
    const post = await saveNewPost(req.user.id, {
      type: draft.type,
      community: draft.community?.name,
      title: draft.title,
      body: draft.body,
      url: draft.url,
    });
    await draft.deleteOne();
    res.status(201).json(await toPostResponse(post, req.user.id));
  } catch (err) {
    next(err);
  }
}
