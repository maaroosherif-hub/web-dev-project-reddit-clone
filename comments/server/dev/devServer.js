// ============================================================================
// PRACTICE ONLY: run the real API with NO MongoDB installed.
//
//   npm run dev:server
//
// It starts a temporary MongoDB in memory (mongodb-memory-server), fills it
// with sample data, and starts the API on http://localhost:5000.
// Everything is thrown away when you stop it (Ctrl+C), so every start is fresh.
//
// It also adds GET /api/dev/session, which hands the practice page a login
// token for each sample user (Team 2's real login will do this later).
// ============================================================================
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app.js';
import { seed } from './seed.js';

process.env.JWT_SECRET ||= 'practice-secret-not-for-production';
// The AI moderation service (comments-workspace/ai). If it isn't running,
// comments still work; they just aren't checked. AI_URL= (empty) turns it off.
process.env.AI_URL ??= 'http://localhost:8001';
// Keep the downloaded MongoDB inside this project's node_modules, wherever
// the command is started from, so it's only downloaded once.
process.env.MONGOMS_DOWNLOAD_DIR ||= fileURLToPath(new URL('../../node_modules/.cache/mongodb-memory-server', import.meta.url));
const PORT = process.env.PORT || 5000;

console.log('Starting an in-memory MongoDB (the first time it downloads MongoDB, ~1 minute)...');
const mongo = await MongoMemoryServer.create();
await mongoose.connect(mongo.getUri());
const { users, post, emptyPost, busyPost } = await seed();

// Same payload shape the real login should sign: { id, username }.
const tokenFor = (user) => jwt.sign({ id: user.id, username: user.username }, process.env.JWT_SECRET, { expiresIn: '7d' });
const viewer = (user, isModerator = false) => ({ user: { id: user.id, username: user.username }, token: tokenFor(user), isModerator });

const devRouter = Router();
devRouter.get('/session', (req, res) => {
  res.json({
    posts: { main: post.id, empty: emptyPost.id, busy: busyPost.id },
    viewers: {
      baher: viewer(users.baher),
      omar: viewer(users.omar),
      moderator: viewer(users.mod, true),
    },
  });
});

createApp({ devRouter }).listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
  console.log(`Try: http://localhost:${PORT}/api/posts/${post.id}/comments`);
});

// Ctrl+C: stop the database cleanly.
process.on('SIGINT', async () => {
  await mongoose.disconnect();
  await mongo.stop();
  process.exit(0);
});
