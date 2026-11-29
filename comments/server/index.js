// ============================================================================
// Starts the real server: connect to MongoDB, then listen for requests.
//
// Needs two settings in server/.env (never commit it, copy .env.example):
//   MONGO_URI   the database address (e.g. MongoDB Atlas)
//   JWT_SECRET  the secret used to sign login tokens
// Run with:  npm run server
// ============================================================================
import mongoose from 'mongoose';
import { createApp } from './app.js';

const { MONGO_URI, JWT_SECRET, PORT = 5000 } = process.env;

if (!MONGO_URI || !JWT_SECRET) {
  console.error('Missing MONGO_URI or JWT_SECRET. Copy server/.env.example to server/.env and fill it in.');
  process.exit(1);
}

await mongoose.connect(MONGO_URI);
console.log('Connected to MongoDB');

createApp().listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
