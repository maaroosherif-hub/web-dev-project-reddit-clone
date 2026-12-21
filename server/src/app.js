import express from 'express';
import cors from 'cors';
import path from 'node:path';
import os from 'node:os';
import communityRoutes from './routes/communityRoutes.js';
import postRoutes from './routes/postRoutes.js';
import commentRoutes from './routes/commentRoutes.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import savedPostRoutes from './routes/savedPostRoutes.js';
import draftRoutes from './routes/draftRoutes.js';

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

// pod = the name of the machine (or container) that answered.
// With several copies running, it shows which copy got the request.
app.get('/api/health', (req, res) => {
  res.json({ ok: true, pod: os.hostname() });
});

// Feature routes. Each feature mounts its router here.
// Comments first: their URLs start with /api/posts/:id/comments, and the posts
// router asks for a login on everything it receives, which would block reading comments logged out.
app.use('/api', commentRoutes);
app.use('/api/communities', communityRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/drafts', draftRoutes);
app.use('/api/saved', savedPostRoutes);

// A simple page for trying the API in the browser while developing.
if (process.env.NODE_ENV !== 'production') {
  app.use('/dev', express.static(path.join(import.meta.dirname, '../dev')));
}

app.use('/api', (req, res) => {
  res.status(404).json({ message: 'Not found' });
});

app.use((err, req, res, next) => {
  // Mongoose: a schema rule failed (required, maxlength, match...). Send the first message.
  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: Object.values(err.errors)[0].message });
  }

  // Mongoose: an id that isn't a valid ObjectId.
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid id' });
  }

  // Broken JSON in the request body.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON' });
  }

  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? 'Something went wrong' : err.message });
});

export default app;
