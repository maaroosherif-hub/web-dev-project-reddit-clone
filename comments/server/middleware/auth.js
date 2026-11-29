// ============================================================================
// Login check. PRACTICE VERSION: Team 2 owns the real one.
//
// The frontend sends the token in a header:  Authorization: Bearer <token>
// We check the token's signature with JWT_SECRET. If it's valid, we know who
// the user is WITHOUT trusting anything else the browser sent.
//
// When Team 2's middleware exists, delete this file and import theirs. The
// only thing the comments code needs is:  req.user = { id, username }
// ============================================================================
import jwt from 'jsonwebtoken';
import { HttpError } from '../utils/httpError.js';

// Reads and checks the token. Returns the user, or null if there is no token.
function readUser(req) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return null;

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    return { id: payload.id, username: payload.username };
  } catch {
    // Expired, edited by hand, or signed with another secret.
    throw new HttpError(401, 'Your session has expired. Please log in again.');
  }
}

// For routes that need a logged-in user (create, edit, delete, remove).
export function requireAuth(req, res, next) {
  const user = readUser(req);
  if (!user) throw new HttpError(401, 'You must be logged in');
  req.user = user;
  next();
}

// For routes anyone can use, where knowing the user is still useful (reading).
// A bad or expired token here just means "read as a guest", not an error.
export function optionalAuth(req, res, next) {
  try {
    req.user = readUser(req);
  } catch {
    req.user = null;
  }
  next();
}
