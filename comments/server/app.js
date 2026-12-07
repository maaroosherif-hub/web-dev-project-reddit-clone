// ============================================================================
// The Express app: middleware + routes, but NOT the database connection or
// app.listen(). Keeping those out (in index.js) lets the tests start the app
// on any port with their own test database.
//
// PRACTICE VERSION: Team 3 owns the real server/app.js. When it exists, the
// comments part is just these two lines in their file:
//   import commentRoutes from './routes/commentRoutes.js';
//   app.use('/api', commentRoutes);
// ============================================================================
import express from 'express';
import commentRoutes from './routes/commentRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';

// The models must be registered before a request uses them.
import './models/Comment.js';
import './models/CommentVote.js';
import './models/stubs/User.js';
import './models/stubs/Community.js';
import './models/stubs/Post.js';

// devRouter: extra practice-only routes (used by dev/devServer.js). Not in the real app.
export function createApp({ devRouter } = {}) {
  const app = express();

  // CORS: the React app runs on another port (5173), so the browser asks
  // permission first. Practice version; Team 3 will probably use the cors package.
  app.use((req, res, next) => {
    res.set('Access-Control-Allow-Origin', process.env.CLIENT_URL || 'http://localhost:5173');
    res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
    if (req.method === 'OPTIONS') return res.sendStatus(204); // the browser's "may I?" request
    next();
  });

  // Reads JSON request bodies into req.body. The limit stops huge requests.
  app.use(express.json({ limit: '100kb' }));

  app.use('/api', commentRoutes);
  if (devRouter) app.use('/api/dev', devRouter);

  // Unknown URL → 404 as JSON (instead of Express's HTML page).
  app.use((req, res) => res.status(404).json({ message: 'Not found' }));

  // Must be last: catches every error thrown above.
  app.use(errorHandler);

  return app;
}
