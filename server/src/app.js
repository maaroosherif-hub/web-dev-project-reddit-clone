import express from 'express';
import cors from 'cors';
import path from 'node:path';
import os from 'node:os';
import communityRoutes from './routes/communityRoutes.js';
import searchRoutes from './routes/searchRoutes.js';
import postRoutes from './routes/postRoutes.js';
import commentRoutes from './routes/commentRoutes.js';
import voteRoutes from './routes/voteRoutes.js';
import feedRoutes from './routes/feedRoutes.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import savedPostRoutes from './routes/savedPostRoutes.js';
import draftRoutes from './routes/draftRoutes.js';
import chatRoutes from './routes/chatRoutes.js';

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

// pod = the name of the machine (or container) that answered.
// With several copies running, it shows which copy got the request.
app.get('/api/health', (req, res) => {
  res.json({ ok: true, pod: os.hostname() });
});

// Feature routes.
app.use('/api', commentRoutes);
app.use('/api/communities', communityRoutes);
app.use('/api', voteRoutes);
app.use('/api', feedRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/saved', savedPostRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/drafts', draftRoutes);
app.use('/api/chats', chatRoutes);

// A simple page for trying the API in the browser while developing.
if (process.env.NODE_ENV !== 'production') {
  app.use('/dev', express.static(path.join(import.meta.dirname, '../dev')));
}

app.use('/api', (req, res) => {
  res.status(404).json({ message: 'Not found' });
});

app.use((err, req, res, next) => {
  // Mongoose schema validation error.
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      message: Object.values(err.errors)[0].message
    });
  }

  // Invalid ObjectId.
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid id' });
  }

  // Broken JSON in the request body.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON' });
  }

  const status = err.status || 500;

  if (status === 500) console.error(err);

  res.status(status).json({
    message: status === 500 ? 'Something went wrong' : err.message
  });
});

export default app;