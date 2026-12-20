import jwt from 'jsonwebtoken';
import { httpError } from '../utils/httpError.js';

// The frontend sends the token in a header:  Authorization: Bearer <token>
// Returns { id, username }, or null if there is no token.
// Throws if the token is fake, edited or expired.
function readUser(req) {
  const [scheme, token] = (req.get('authorization') || '').split(' ');
  if (scheme !== 'Bearer' || !token) return null;

  try {
    // verify checks the signature with our secret and the expiry date.
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    return { id: payload.id, username: payload.username };
  } catch {
    throw httpError(401, 'Your session has expired. Please log in again.');
  }
}

// For routes that need a logged-in user (create, edit, delete, join...).
// Replaces devAuth: it sets req.user the same way, but from a real token.
export function requireAuth(req, res, next) {
  const user = readUser(req);
  if (!user) throw httpError(401, 'You need to log in');
  req.user = user;
  next();
}

// For routes anyone can read, where knowing the user still helps
// (e.g. showing your own vote). A missing or bad token = guest: req.user = null.
export function optionalAuth(req, res, next) {
  try {
    req.user = readUser(req);
  } catch {
    req.user = null;
  }
  next();
}
