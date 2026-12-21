// The ONLY place in the frontend that talks to the server.
// Pages and components call these functions; they never call fetch() themselves.

export const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5000';

// ---- Login token (Team 2) ----

const TOKEN_KEY = 'token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function readToken(token) {
  try {
    const payload = token.split('.')[1]
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    return JSON.parse(atob(payload));
  } catch {
    return null;
  }
}

// ---- Shared HTTP request function ----

async function request(path, options = {}) {
  const token = getToken();

  const isFormData = options.body instanceof FormData;

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers: {
        ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    // fetch only throws when there is no answer at all (server down, no internet).
    throw new Error("Can't reach the server. Check your connection and try again.");
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && token && getToken() === token) {
      setToken('');
      window.dispatchEvent(new Event('auth:expired'));
    }

    const error = new Error(
      data?.message || `Request failed (${response.status})`
    );

    error.status = response.status;
    throw error;
  }

  return data;
}

// ---- Communities (Taher's endpoints) ----

export function getMyCommunities() {
  return request('/api/communities/mine');
}

export function getCommunity(name) {
  return request(`/api/communities/${encodeURIComponent(name)}`);
}

export function createCommunity(name, description) {
  return request('/api/communities', {
    method: 'POST',
    body: JSON.stringify({ name, description }),
  });
}

export function joinCommunity(name) {
  return request(`/api/communities/${encodeURIComponent(name)}/join`, {
    method: 'POST',
  });
}

export function leaveCommunity(name) {
  return request(`/api/communities/${encodeURIComponent(name)}/join`, {
    method: 'DELETE',
  });
}

export function getMembers(name) {
  return request(`/api/communities/${encodeURIComponent(name)}/members`);
}

export function getCommunityPosts(name, page = 1) {
  return request(
    `/api/communities/${encodeURIComponent(name)}/posts?page=${page}`
  );
}

export function removeCommunityPost(name, postId) {
  return request(
    `/api/communities/${encodeURIComponent(name)}/posts/${postId}/remove`,
    { method: 'POST' }
  );
}

export function updateCommunity(name, changes) {
  return request(`/api/communities/${encodeURIComponent(name)}`, {
    method: 'PATCH',
    body: JSON.stringify(changes),
  });
}

export function getBans(name) {
  return request(`/api/communities/${encodeURIComponent(name)}/bans`);
}

// who = { username } (typed in mod tools) or { userId } (from the members list).
export function banUser(name, who, reason) {
  return request(`/api/communities/${encodeURIComponent(name)}/bans`, {
    method: 'POST',
    body: JSON.stringify({ ...who, reason }),
  });
}

export function unbanUser(name, userId) {
  return request(
    `/api/communities/${encodeURIComponent(name)}/bans/${userId}`,
    { method: 'DELETE' }
  );
}

// ---- Posts (Omar) ----

export function createPost(data) {
  return request('/api/posts', {
    method: 'POST',
    body: JSON.stringify(data),
  });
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

export function updatePost(postId, body) {
  return request(`/api/posts/${encodeURIComponent(postId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ body }),
  });
}

export function deletePost(postId) {
  return request(`/api/posts/${encodeURIComponent(postId)}`, {
    method: 'DELETE',
  });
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

export function getSavedPosts(page = 1) {
  return request(`/api/saved?page=${page}`);
}

export function getSavedState(postId) {
  return request(`/api/saved/${encodeURIComponent(postId)}`);
}

export function savePost(postId) {
  return request(`/api/saved/${encodeURIComponent(postId)}`, {
    method: 'PUT',
  });
}

export function unsavePost(postId) {
  return request(`/api/saved/${encodeURIComponent(postId)}`, {
    method: 'DELETE',
  });
}

// ---- Comments (Baher's endpoints) ----

export function getComments(postId, sort = 'best') {
  return request(`/api/posts/${postId}/comments?sort=${sort}`);
}

export function getReplies(commentId, sort = 'best') {
  return request(`/api/comments/${commentId}/replies?sort=${sort}`);
}

export function createComment(postId, body, parentId = null) {
  return request(`/api/posts/${postId}/comments`, {
    method: 'POST',
    body: JSON.stringify({ body, parentId }),
  });
}

export function updateComment(commentId, body) {
  return request(`/api/comments/${commentId}`, {
    method: 'PUT',
    body: JSON.stringify({ body }),
  });
}

export function deleteComment(commentId) {
  return request(`/api/comments/${commentId}`, {
    method: 'DELETE',
  });
}

export function voteComment(commentId, value) {
  return request(`/api/comments/${commentId}/vote`, {
    method: 'POST',
    body: JSON.stringify({ value }),
  });
}

export function removeComment(commentId) {
  return request(`/api/comments/${commentId}/remove`, {
    method: 'POST',
  });
}

export function approveComment(commentId) {
  return request(`/api/comments/${commentId}/approve`, {
    method: 'POST',
  });
}

// ---- Voting & Feed (Youssef's endpoints) ----

// value: 1 = upvote, -1 = downvote, 0 = take the vote back.
// Answer: { id, score, userVote }
export function votePost(postId, value) {
  return request(`/api/posts/${postId}/vote`, { method: 'POST', body: JSON.stringify({ value }) });
}

// One page of the home feed. sort: 'new' | 'top'. range (for top): 'day' | 'week' | 'month' | 'year' | 'all'.
// page starts at 1. Answer: { posts, page, hasMore }. Each post has score and userVote.
export function getFeed(sort = 'new', page = 1, range = 'all') {
  return request(`/api/feed?sort=${sort}&page=${page}&range=${range}`);
}

// ---- Search endpoints (Etribby) ----

export function getSearchSuggestions(query, signal) {
  return request(
    `/api/search/suggestions?q=${encodeURIComponent(query)}`,
    { signal }
  );
}

export function searchCommunities(query, signal) {
  return request(
    `/api/search/communities?q=${encodeURIComponent(query)}`,
    { signal }
  );
}

export function searchPosts(query, signal) {
  return request(
    `/api/search/posts?q=${encodeURIComponent(query)}`,
    { signal }
  );
}

export function searchUsers(query, signal) {
  return request(
    `/api/search/users?q=${encodeURIComponent(query)}`,
    { signal }
  );
}
export function searchMedia(query, signal) {
  return request(
    `/api/search/media?q=${encodeURIComponent(query)}`,
    { signal }
  );
}
export function searchComments(query, signal) {
  return request(
    `/api/search/comments?q=${encodeURIComponent(query)}`,
    { signal }
  );
}

// ---- AI endpoints (Etribby) ----

export function summarizePost(postId) {
  return request(
    `/api/ai/summarize/${encodeURIComponent(postId)}`,
    { method: 'POST' }
  );
}




// ---- Auth & profiles (Team 2: Marwan) ----

export function signup(username, email, password) {
  return request('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ username, email, password }),
  });
}

export function login(emailOrUsername, password) {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ emailOrUsername, password }),
  });
}

export function getMe() {
  return request('/api/auth/me');
}

export function checkUsername(username) {
  return request(
    `/api/auth/username-available?username=${encodeURIComponent(username)}`
  );
}

export function getProfile(username) {
  return request(`/api/users/${encodeURIComponent(username)}`);
}

export function getUserPosts(username, page = 1) {
  return request(
    `/api/users/${encodeURIComponent(username)}/posts?page=${page}`
  );
}

export function getUserComments(username, page = 1) {
  return request(
    `/api/users/${encodeURIComponent(username)}/comments?page=${page}`
  );
}

export function updateMyProfile(changes) {
  return request('/api/users/me', {
    method: 'PATCH',
    body: JSON.stringify(changes),
  });
}

export function changePassword(currentPassword, newPassword) {
  return request('/api/users/me/password', {
    method: 'PATCH',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

// Forgot password, step 1: ask for a reset link. → { message } (the same for every email)
export function forgotPassword(email) {
  return request('/api/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
}

// Forgot password, step 2: code = the part after ?code= in the link. → { token, user }
export function resetPassword(code, newPassword) {
  return request('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ code, newPassword }),
  });
}

// ---- Chat (Taher's endpoints). Live updates come from api/socket.js ----

// My inbox: { chats: [{ id, otherUser, lastMessage, unreadCount, updatedAt }], page, hasMore }
export function getChats(page = 1) {
  return request(`/api/chats?page=${page}`);
}

// { count }: messages to me that I haven't read, for the navbar badge.
export function getUnreadChatCount() {
  return request('/api/chats/unread-count');
}

// Opens my chat with this user (makes it the first time). Returns the inbox row.
export function startChat(username) {
  return request('/api/chats', {
    method: 'POST',
    body: JSON.stringify({ username }),
  });
}

export function getChat(chatId) {
  return request(`/api/chats/${encodeURIComponent(chatId)}`);
}

// { messages (oldest → newest), hasMore }. before = the oldest message id I have.
export function getMessages(chatId, before = '') {
  const query = before ? `?before=${encodeURIComponent(before)}` : '';
  return request(`/api/chats/${encodeURIComponent(chatId)}/messages${query}`);
}

export function sendMessage(chatId, body) {
  return request(`/api/chats/${encodeURIComponent(chatId)}/messages`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  });
}

export function markChatRead(chatId) {
  return request(`/api/chats/${encodeURIComponent(chatId)}/read`, { method: 'POST' });
}

// ---- Notifications. Live ones come from api/socket.js ("notification:new") ----

// { notifications: [{ id, type, actor, post, community, count, readAt, updatedAt }], page, hasMore }
export function getNotifications(page = 1) {
  return request(`/api/notifications?page=${page}`);
}

// { count }: the number on the bell
export function getUnreadNotificationCount() {
  return request('/api/notifications/unread-count');
}

export function markNotificationRead(id) {
  return request(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' });
}

export function markAllNotificationsRead() {
  return request('/api/notifications/read-all', { method: 'POST' });
}
