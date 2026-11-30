import mongoose from 'mongoose';
import { httpError } from '../utils/httpError.js';

// TEMPORARY: stands in for Team 2's requireAuth until login exists, then it gets replaced.
// Uses the "x-user-id" header if the request sends one (the test page does, so you can
// switch between two users), otherwise DEV_USER_ID from .env.
export function devAuth(req, res, next) {
  const id = req.get('x-user-id') || process.env.DEV_USER_ID;

  if (!id || !mongoose.isValidObjectId(id)) {
    return next(httpError(401, 'You need to log in'));
  }

  req.user = { id };
  next();
}
