// ============================================================================
// The last middleware in the app. Every error thrown in a route ends up here
// (Express 5 also catches errors from async functions automatically), and is
// sent back as  { message: '...' }  with the right status code.
// api.js on the frontend reads data.message and shows it to the user.
// ============================================================================
import { HttpError } from '../utils/httpError.js';

// eslint-disable-next-line no-unused-vars -- Express knows it's an error handler because it has 4 arguments
export function errorHandler(err, req, res, next) {
  // Our own errors: we chose the status and the message.
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message });
  }

  // Mongoose: an id that isn't a valid ObjectId, e.g. /api/comments/abc
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid id' });
  }

  // Mongoose: a schema rule failed (required, maxlength, ...). Send the first message.
  if (err.name === 'ValidationError') {
    const first = Object.values(err.errors)[0];
    return res.status(400).json({ message: first.message });
  }

  // Broken JSON in the request body.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON' });
  }

  // Anything else is a bug on our side. Log it, but don't show internals to the user.
  console.error(err);
  return res.status(500).json({ message: 'Something went wrong. Please try again.' });
}
