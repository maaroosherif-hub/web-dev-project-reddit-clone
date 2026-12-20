// ============================================================================
// api.js — the ONLY place in the frontend that talks to the backend.
//
// Components never call fetch() themselves. They call these functions.
//   USE_MOCK = true  → answers come from ./mock (no backend needed)
//   USE_MOCK = false → real HTTP requests to the Express server
// Switching to the real backend later = flipping this one flag.
// ============================================================================

import {
  mockGetComments,
  mockCreateComment,
  mockUpdateComment,
  mockDeleteComment,
  mockRemoveComment,
  mockVoteComment,
  mockGetReplies,
  mockApproveComment,
} from './mock/commentsMock.js';

// false = use the real Express API (start it first: npm run dev:server).
export const USE_MOCK = false;

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Practice-app stand-in for the logged-in user. In the real app this comes
// from Team 2's auth (the JWT token), and the SERVER decides who you are.
let mockSession = { user: null, isModerator: false };
export function setMockSession(session) {
  mockSession = session;
}

// Sends one request to the real backend: adds JSON + login token headers,
// and turns an error response into a thrown Error (so callers use try/catch).
async function request(path, options = {}) {
  const token = localStorage.getItem('token');
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.message || `Request failed (${response.status})`);
  return data;
}

// PRACTICE ONLY: sample users' login tokens and post ids from the dev server.
// The real app gets the token from Team 2's login instead.
export async function getDevSession() {
  return request('/api/dev/session');
}

// ------------------------------- Comments -------------------------------

export async function getComments(postId, sort = 'best') {
  if (USE_MOCK) return mockGetComments(postId, sort, mockSession.user);
  return request(`/api/posts/${postId}/comments?sort=${sort}`);
}

export async function createComment(postId, body, parentId = null) {
  if (USE_MOCK) return mockCreateComment(postId, body, parentId, mockSession.user);
  return request(`/api/posts/${postId}/comments`, {
    method: 'POST',
    body: JSON.stringify({ body, parentId }),
  });
}

export async function updateComment(commentId, body) {
  if (USE_MOCK) return mockUpdateComment(commentId, body, mockSession.user);
  return request(`/api/comments/${commentId}`, {
    method: 'PUT',
    body: JSON.stringify({ body }),
  });
}

export async function deleteComment(commentId) {
  if (USE_MOCK) return mockDeleteComment(commentId, mockSession.user);
  return request(`/api/comments/${commentId}`, { method: 'DELETE' });
}

export async function removeComment(commentId) {
  if (USE_MOCK) return mockRemoveComment(commentId, mockSession.isModerator, mockSession.user);
  return request(`/api/comments/${commentId}/remove`, { method: 'POST' });
}

// Moderator: "the AI's flag was wrong, this comment is fine".
export async function approveComment(commentId) {
  if (USE_MOCK) return mockApproveComment(commentId, mockSession.isModerator, mockSession.user);
  return request(`/api/comments/${commentId}/approve`, { method: 'POST' });
}

// "N more replies": everything under one comment, at every depth.
export async function getReplies(commentId, sort = 'best') {
  if (USE_MOCK) return mockGetReplies(commentId, sort, mockSession.user);
  return request(`/api/comments/${commentId}/replies?sort=${sort}`);
}

// value: 1 = upvote, -1 = downvote, 0 = take the vote back.
export async function voteComment(commentId, value) {
  if (USE_MOCK) return mockVoteComment(commentId, value, mockSession.user);
  return request(`/api/comments/${commentId}/vote`, {
    method: 'POST',
    body: JSON.stringify({ value }),
  });
}
