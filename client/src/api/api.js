// The ONLY place in the frontend that talks to the server.
// Pages and components call these functions; they never call fetch() themselves.

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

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


//Youssef's endpoint Voting and Feed 
// value: 1 = upvote, -1 = downvote, 0 = take the vote back.
// Answer: { id, score, userVote }

export function votePost(postId, value) {
  return request(`/api/posts/${postId}/vote`, { method: 'POST', body: JSON.stringify({ value }) })
}

// one page of posts sort: 'new' or 'top. page starts at 1
// we get back a list of posts with its score and userVote.

export function getFeed(sort = 'new', page = 1) {
  return request(`/api/feed?sort=${sort}&page=${page}`)
}
