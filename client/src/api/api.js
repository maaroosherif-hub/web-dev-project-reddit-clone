// The ONLY place in the frontend that talks to the server.
// Pages and components call these functions; they never call fetch() themselves.

// Empty ("") = same address as the website: the Docker build uses that, and nginx passes /api on to the server.
const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5000';

// TEMPORARY until Team 2's login exists: Taher's devAuth reads this header.
// Empty = the server uses DEV_USER_ID from server/.env.
export function getDevUserId() {
  return localStorage.getItem('devUserId') || '';
}

export function setDevUserId(id) {
  if (id) localStorage.setItem('devUserId', id);
  else localStorage.removeItem('devUserId');
}

// Sends one request to the server:
// adds the headers, turns the answer into data, and throws an Error with the
// server's message if something went wrong (so pages can use try/catch).
async function request(path, options = {}) {
  const devUserId = getDevUserId();
  // File uploads (FormData) must let the browser set Content-Type itself.
  const isFormData = options.body instanceof FormData;

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(devUserId ? { 'x-user-id': devUserId } : {}),
      ...options.headers,
    },
  });

  // Some answers (e.g. 204 No Content) have no body.
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message || `Request failed (${response.status})`);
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

// One post by its id, with canEdit / canModerate for the current user.
export function getPost(postId) {
  return request(`/api/posts/${encodeURIComponent(postId)}`);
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

// ---- Voting & Feed (Youssef's endpoints) ----

// value: 1 = upvote, -1 = downvote, 0 = take the vote back.
// Answer: { id, score, userVote }
export function votePost(postId, value) {
  return request(`/api/posts/${postId}/vote`, { method: 'POST', body: JSON.stringify({ value }) });
}

// One page of the home feed. sort: 'new' | 'top'. range (for top): 'day' | 'week' | 'all'.
// page starts at 1. Answer: { posts, page, hasMore }. Each post has score and userVote.
export function getFeed(sort = 'new', page = 1, range = 'all') {
  return request(`/api/feed?sort=${sort}&page=${page}&range=${range}`);
}