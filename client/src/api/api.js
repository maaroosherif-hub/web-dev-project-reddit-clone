// ============================================================================
// api.js — the ONLY place in the frontend that talks to the backend.
//
// Pages and components never call fetch() directly. They call functions
// exported from this file (getPosts, votePost, login, ...).
//
// USE_MOCK = true  → functions return fake data from ./mock (no backend needed)
// USE_MOCK = false → functions call the real Express API with fetch()
// ============================================================================

export const USE_MOCK = true;

// Where the real backend lives. Can be overridden with a VITE_API_URL
// variable in client/.env (e.g. after deployment).
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Small helper so mock functions feel like a real network call.
export const fakeDelay = (ms = 300) =>
  new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Sends a request to the real backend.
 * - Adds the JSON header and the login token (if we have one).
 * - Turns the response into JSON.
 * - Throws an Error with the server's message if the request failed,
 *   so callers can use try/catch.
 *
 * Example: request('/api/posts/p1/vote', { method: 'POST', body: JSON.stringify({ value: 1 }) })
 */
export async function request(path, options = {}) {
  const token = localStorage.getItem('token');
  const isFormData = options.body instanceof FormData;

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      // For file uploads (FormData) the browser must set Content-Type itself.
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  // Some responses (e.g. 204 No Content) have no body.
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message || `Request failed (${response.status})`);
  }
  return data;
}

// ----------------------------------------------------------------------------
// Feature functions go below, grouped by feature. Each one has a mock branch
// and a real branch. Example pattern:
//
// export async function getPost(postId) {
//   if (USE_MOCK) return mockGetPost(postId);
//   return request(`/api/posts/${postId}`);
// }
// ----------------------------------------------------------------------------
