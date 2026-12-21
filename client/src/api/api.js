// The ONLY place in the frontend that talks to the server.
// Pages and components call these functions; they never call fetch() themselves.

// Empty ("") = same address as the website: the Docker build uses that, and nginx passes /api on to the server.
const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5000';

// TEMPORARY until every route uses Team 2's requireAuth: Taher's devAuth reads this header.
// Empty = the server uses DEV_USER_ID from server/.env. When you're logged in,
// request() sends your real id instead (see below).
export function getDevUserId() {
  return localStorage.getItem('devUserId') || '';
}

export function setDevUserId(id) {
  if (id) localStorage.setItem('devUserId', id);
  else localStorage.removeItem('devUserId');
}

// ---- Login token (Team 2) ----
// After you log in, the server gives a token (a long signed string). It's kept in
// localStorage, so you stay logged in after closing the tab, and sent with every request.
const TOKEN_KEY = 'token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

// A token has 3 parts: header.payload.signature. The payload is only base64 text,
// so the browser can READ it: { id, username, iat, exp } (exp = when it stops working,
// in seconds). Only the server can check that it's real, so the browser never
// trusts it for anything important.
export function readToken(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload));
  } catch {
    return null; // no token, or not a token
  }
}

// Sends one request to the server:
// adds the headers, turns the answer into data, and throws an Error with the
// server's message if something went wrong (so pages can use try/catch).
// The Error also has .status (e.g. 404), so a page can tell "not found" apart.
async function request(path, options = {}) {
  const token = getToken();
  // Routes that still use devAuth learn who you are from the x-user-id header.
  // Logged in → we send YOUR id there too, so everything you do is done as you.
  // Logged out → the Dev user bar's choice, like before.
  const userId = readToken(token)?.id || getDevUserId();
  // File uploads (FormData) must let the browser set Content-Type itself.
  const isFormData = options.body instanceof FormData;

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(userId ? { 'x-user-id': userId } : {}),
      ...options.headers,
    },
  });

  // Some answers (e.g. 204 No Content) have no body.
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    // 401 while we HAVE a token = the server doesn't accept it any more (it expired,
    // or the account is gone). Forget it, and tell the app (AuthProvider listens) to log out.
    // getToken() === token: skip it if you logged in again while this request was running.
    if (response.status === 401 && token && getToken() === token) {
      setToken('');
      window.dispatchEvent(new Event('auth:expired'));
    }
    const error = new Error(data?.message || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return data;
}

// ---- Communities (Taher's endpoints) ----

// The communities the current user joined: [{ id, name, iconUrl }]
export function getMyCommunities() {
  return request('/api/communities/mine');
}

// A community: { id, name, description, iconUrl, bannerUrl, creator, rules, memberCount,
//   createdAt, isMember, isModerator, isBanned }. rules: [{ title, description }]
export function getCommunity(name) {
  return request(`/api/communities/${encodeURIComponent(name)}`);
}

export function createCommunity(name, description) {
  return request('/api/communities', { method: 'POST', body: JSON.stringify({ name, description }) });
}

// Join and leave both answer { memberCount, isMember }.
export function joinCommunity(name) {
  return request(`/api/communities/${encodeURIComponent(name)}/join`, { method: 'POST' });
}

export function leaveCommunity(name) {
  return request(`/api/communities/${encodeURIComponent(name)}/join`, { method: 'DELETE' });
}

// [{ id, joinedAt, isModerator }] (id = the user's id)
export function getMembers(name) {
  return request(`/api/communities/${encodeURIComponent(name)}/members`);
}

// One page of the community's posts, newest first: { posts, page, hasMore }. page starts at 1.
export function getCommunityPosts(name, page = 1) {
  return request(`/api/communities/${encodeURIComponent(name)}/posts?page=${page}`);
}

// Moderators only.
export function removeCommunityPost(name, postId) {
  return request(`/api/communities/${encodeURIComponent(name)}/posts/${postId}/remove`, { method: 'POST' });
}

// Moderators only. changes: { description, rules, iconUrl, bannerUrl }, send only what changed.
export function updateCommunity(name, changes) {
  return request(`/api/communities/${encodeURIComponent(name)}`, { method: 'PATCH', body: JSON.stringify(changes) });
}

// Moderators only: [{ id, reason, bannedAt }] (id = the user's id)
export function getBans(name) {
  return request(`/api/communities/${encodeURIComponent(name)}/bans`);
}

// Moderators only. The banned user also stops being a member.
export function banUser(name, userId, reason) {
  return request(`/api/communities/${encodeURIComponent(name)}/bans`, {
    method: 'POST',
    body: JSON.stringify({ userId, reason }),
  });
}

// Moderators only.
export function unbanUser(name, userId) {
  return request(`/api/communities/${encodeURIComponent(name)}/bans/${userId}`, { method: 'DELETE' });
}

// ---- Posts (Omar) ----

// Create a text post. data = { community: 'webdev', title, body }
// Returns the new post (with its id).
export function createPost(data) {
  return request('/api/posts', { method: 'POST', body: JSON.stringify(data) });
}

// Create an image post. data = { community, title, body, file } (file = the picked image).
// Files can't go in JSON, so we send FORM DATA (multipart/form-data): one part per field.
// request() sees FormData and lets the browser set the right Content-Type itself.
export function createImagePost({ community, title, body, file }) {
  const form = new FormData();
  form.append('type', 'image');
  form.append('community', community);
  form.append('title', title);
  form.append('body', body);
  form.append('image', file); // the server's multer reads the field called "image"
  return request('/api/posts', { method: 'POST', body: form });
}

// One post by its id, with canEdit / canModerate for the current user.
export function getPost(postId) {
  return request(`/api/posts/${encodeURIComponent(postId)}`);
}

// Edit your own text post. Only the body can change. Returns the updated post.
export function updatePost(postId, body) {
  return request(`/api/posts/${encodeURIComponent(postId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ body }),
  });
}

// Delete your own post (soft delete). Returns the post as everyone now sees it: "[deleted]".
export function deletePost(postId) {
  return request(`/api/posts/${encodeURIComponent(postId)}`, { method: 'DELETE' });
}

// ---- Drafts (slice 6): private, only the logged-in user's own ----

// My drafts, last saved first: [{ id, type, title, body, url, community, updatedAt }]
export function getDrafts() {
  return request('/api/drafts');
}

export function getDraft(draftId) {
  return request(`/api/drafts/${encodeURIComponent(draftId)}`);
}

// data = { type, community, title, body, url }. Half-finished is fine for a draft.
export function createDraft(data) {
  return request('/api/drafts', { method: 'POST', body: JSON.stringify(data) });
}

export function updateDraft(draftId, data) {
  return request(`/api/drafts/${encodeURIComponent(draftId)}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export function deleteDraft(draftId) {
  return request(`/api/drafts/${encodeURIComponent(draftId)}`, { method: 'DELETE' });
}

// Turns the draft into a real post (same checks as createPost). Returns the new post.
export function publishDraft(draftId) {
  return request(`/api/drafts/${encodeURIComponent(draftId)}/publish`, { method: 'POST' });
}

// ---- Saved posts (Taher's endpoints) ----

// My saved posts, the last one I saved first: { posts, page, hasMore } (10 per page)
export function getSavedPosts(page = 1) {
  return request(`/api/saved?page=${page}`);
}

// { isSaved } for one post (the post page uses it).
export function getSavedState(postId) {
  return request(`/api/saved/${encodeURIComponent(postId)}`);
}

// Save and unsave both answer { isSaved }. Doing either twice is fine.
export function savePost(postId) {
  return request(`/api/saved/${encodeURIComponent(postId)}`, { method: 'PUT' });
}

export function unsavePost(postId) {
  return request(`/api/saved/${encodeURIComponent(postId)}`, { method: 'DELETE' });
}

// ---- Comments (Baher's endpoints) ----
// A comment: { id, postId, parentId, depth, author: { id, username } | null, body,
//   upvotes, downvotes, myVote, moreReplies, isDeleted, isRemoved, isEdited,
//   isFlagged, flagReason, createdAt, updatedAt }

// The whole thread as a FLAT list (the component builds the tree). sort: 'best' | 'new'
export function getComments(postId, sort = 'best') {
  return request(`/api/posts/${postId}/comments?sort=${sort}`);
}

// "N more replies": everything under one comment, at every depth.
export function getReplies(commentId, sort = 'best') {
  return request(`/api/comments/${commentId}/replies?sort=${sort}`);
}

// parentId = the comment you reply to, null for a top-level comment.
export function createComment(postId, body, parentId = null) {
  return request(`/api/posts/${postId}/comments`, { method: 'POST', body: JSON.stringify({ body, parentId }) });
}

export function updateComment(commentId, body) {
  return request(`/api/comments/${commentId}`, { method: 'PUT', body: JSON.stringify({ body }) });
}

export function deleteComment(commentId) {
  return request(`/api/comments/${commentId}`, { method: 'DELETE' });
}

// value: 1 = upvote, -1 = downvote, 0 = take the vote back.
export function voteComment(commentId, value) {
  return request(`/api/comments/${commentId}/vote`, { method: 'POST', body: JSON.stringify({ value }) });
}

// Moderators only.
export function removeComment(commentId) {
  return request(`/api/comments/${commentId}/remove`, { method: 'POST' });
}

// Moderators only: the AI's flag was wrong, keep the comment.
export function approveComment(commentId) {
  return request(`/api/comments/${commentId}/approve`, { method: 'POST' });
}

// ---- Auth & profiles (Team 2: Marwan) ----
// Your own user: { id, username, email, displayName, bio, avatarUrl, createdAt, updatedAt }
// (only YOUR user has email; other people's profiles never show it)

// Sign up and log in both answer { token, user }. AuthProvider saves the token.
export function signup(username, email, password) {
  return request('/api/auth/signup', { method: 'POST', body: JSON.stringify({ username, email, password }) });
}

export function login(emailOrUsername, password) {
  return request('/api/auth/login', { method: 'POST', body: JSON.stringify({ emailOrUsername, password }) });
}

// Who does the saved token belong to? → { user }. Used when the page loads.
export function getMe() {
  return request('/api/auth/me');
}

// → { available, message }. The sign-up form asks while you type.
export function checkUsername(username) {
  return request(`/api/auth/username-available?username=${encodeURIComponent(username)}`);
}

// Anyone's public profile:
// { id, username, displayName, bio, avatarUrl, createdAt, postCount, commentCount, isMe }
export function getProfile(username) {
  return request(`/api/users/${encodeURIComponent(username)}`);
}

// A user's posts, newest first: { posts, page, hasMore } (10 per page, same post shape as PostCard)
export function getUserPosts(username, page = 1) {
  return request(`/api/users/${encodeURIComponent(username)}/posts?page=${page}`);
}

// A user's comments, newest first: { comments, page, hasMore }
// comment: { id, body, score, isEdited, createdAt, post: { id, title, communityName } }
export function getUserComments(username, page = 1) {
  return request(`/api/users/${encodeURIComponent(username)}/comments?page=${page}`);
}

// changes: { displayName?, bio?, avatarUrl? } → { user }
export function updateMyProfile(changes) {
  return request('/api/users/me', { method: 'PATCH', body: JSON.stringify(changes) });
}

// → { message: 'Password changed' }
export function changePassword(currentPassword, newPassword) {
  return request('/api/users/me/password', {
    method: 'PATCH',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}
