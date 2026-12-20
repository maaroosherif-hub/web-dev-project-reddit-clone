// Run with: npm run test:moderation
// Tests the Express side of AI moderation with a FAKE AI service (a tiny
// Node server that flags any comment containing "idiot"). The real Python
// service has its own tests: cd ai, then .venv\Scripts\python -m pytest -q
import http from 'node:http';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../server/app.js';
import { seed } from '../server/dev/seed.js';

process.env.JWT_SECRET = 'test-secret';

let failed = 0;
const check = (name, condition) => {
  if (!condition) failed++;
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}`);
};

// ---------- the fake AI service ----------
const aiRequests = [];
const fakeAi = http.createServer((req, res) => {
  let raw = '';
  req.on('data', (chunk) => (raw += chunk));
  req.on('end', () => {
    const body = JSON.parse(raw);
    aiRequests.push(body);
    const flagged = body.body.includes('idiot');
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ flagged, rule: flagged ? 'Be respectful' : null, reason: flagged ? 'Insults another user.' : '', source: 'ai' }));
  });
});
await new Promise((resolve) => fakeAi.listen(0, resolve));
process.env.AI_URL = `http://localhost:${fakeAi.address().port}`;

// ---------- database + app ----------
const mongo = await MongoMemoryServer.create();
await mongoose.connect(mongo.getUri());
const { users, post } = await seed();
const server = createApp().listen(0);
const BASE = `http://localhost:${server.address().port}/api`;
const Comment = mongoose.model('Comment');

const tokenFor = (user) => jwt.sign({ id: user.id, username: user.username }, process.env.JWT_SECRET);
const as = { baher: tokenFor(users.baher), omar: tokenFor(users.omar), mod: tokenFor(users.mod) };

async function call(method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
}
const commentsPath = `/posts/${post.id}/comments`;

// The AI runs in the background, so wait until the database shows its answer.
async function waitFor(condition, ms = 3000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await condition()) return true;
    await new Promise((r) => setTimeout(r, 50));
  }
  return false;
}
const isFlagged = async (id) => (await Comment.findById(id)).isFlagged;

try {
  // ---------- a rude reply gets flagged ----------
  const parent = (await call('GET', commentsPath)).data[0];
  let r = await call('POST', commentsPath, { token: as.omar, body: { body: 'only an idiot writes this', parentId: parent.id } });
  const rude = r.data;
  check('create still answers 201 right away', r.status === 201 && rude.isFlagged === false);
  check('the AI flags it in the background', await waitFor(() => isFlagged(rude.id)));
  const stored = await Comment.findById(rude.id);
  check('the reason is saved as "rule — reason"', stored.flagReason === 'Be respectful — Insults another user.');
  check('a flag does not count as an edit', stored.isEdited === false);

  // ---------- what the AI was sent ----------
  const sent = aiRequests.at(-1);
  check('AI gets the comment text and id', sent.body === 'only an idiot writes this' && sent.commentId === rude.id);
  check('AI gets the community rules (RAG)', sent.community.name === 'webdev' && sent.community.rules[0].title === 'Be respectful');
  check('AI gets the parent comment for context', sent.parentBody === parent.body);
  check('AI gets the author name', sent.author.username === 'omar' && sent.author.flaggedCount === 0);

  // ---------- who sees the flag ----------
  r = await call('GET', commentsPath, { token: as.mod });
  let seen = r.data.find((c) => c.id === rude.id);
  check('the moderator sees the flag and the reason', seen.isFlagged === true && seen.flagReason.startsWith('Be respectful'));
  r = await call('GET', commentsPath, { token: as.baher });
  seen = r.data.find((c) => c.id === rude.id);
  check('a normal user does not', seen.isFlagged === false && seen.flagReason === '');
  r = await call('GET', commentsPath);
  seen = r.data.find((c) => c.id === rude.id);
  check('a logged-out visitor does not', seen.isFlagged === false && seen.flagReason === '');
  r = await call('POST', `/comments/${rude.id}/vote`, { token: as.mod, body: { value: 1 } });
  check('the flag stays visible to the mod after voting', r.data.isFlagged === true);

  // ---------- author history ----------
  r = await call('POST', commentsPath, { token: as.omar, body: { body: 'second comment' } });
  await waitFor(async () => aiRequests.at(-1).commentId === r.data.id);
  check('AI is told about the earlier flag', aiRequests.at(-1).author.flaggedCount === 1);

  // ---------- approve ----------
  r = await call('POST', `/comments/${rude.id}/approve`, { token: as.baher });
  check('approve by a normal user → 403', r.status === 403);
  r = await call('POST', `/comments/${rude.id}/approve`, { token: as.mod });
  check('approve by the mod clears the flag', r.status === 200 && r.data.isFlagged === false && !(await isFlagged(rude.id)));
  check('approve keeps the comment', r.data.body === 'only an idiot writes this' && r.data.isRemoved === false);

  // ---------- edit re-checks ----------
  r = await call('PUT', `/comments/${rude.id}`, { token: as.omar, body: { body: 'you idiot, again' } });
  check('a rude edit is flagged again', await waitFor(() => isFlagged(rude.id)));
  r = await call('PUT', `/comments/${rude.id}`, { token: as.omar, body: { body: 'Sorry, I was rude.' } });
  check('a clean edit clears the flag', await waitFor(async () => !(await isFlagged(rude.id))));

  // ---------- remove clears the flag ----------
  r = await call('POST', commentsPath, { token: as.omar, body: { body: 'idiot idiot' } });
  const toRemove = r.data;
  await waitFor(() => isFlagged(toRemove.id));
  r = await call('POST', `/comments/${toRemove.id}/remove`, { token: as.mod });
  check('removing a flagged comment clears the flag', r.data.isRemoved === true && r.data.isFlagged === false);

  // ---------- the AI never blocks comments ----------
  fakeAi.close();
  r = await call('POST', commentsPath, { token: as.baher, body: { body: 'AI is down, you idiot' } });
  check('AI service down → comment still created (201)', r.status === 201);
  await new Promise((resolve) => setTimeout(resolve, 300));
  check('…and simply not flagged', !(await isFlagged(r.data.id)));

  delete process.env.AI_URL;
  r = await call('POST', commentsPath, { token: as.baher, body: { body: 'no AI_URL, idiot' } });
  await new Promise((resolve) => setTimeout(resolve, 200));
  check('no AI_URL → AI is off, nothing flagged', r.status === 201 && !(await isFlagged(r.data.id)));
} finally {
  server.close();
  fakeAi.close();
  await mongoose.disconnect();
  await mongo.stop();
}

console.log(failed ? `\n${failed} check(s) failed.` : '\nAll checks passed.');
process.exit(failed ? 1 : 0);
