// Run with: npm run test:api
// Starts the real Express app on a temporary in-memory MongoDB, then sends
// real HTTP requests to every endpoint, the way the frontend (or Postman) would.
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

// ---------- setup: database + app on a random free port ----------
const mongo = await MongoMemoryServer.create();
await mongoose.connect(mongo.getUri());
const { users, post, emptyPost } = await seed();
const server = createApp().listen(0);
const BASE = `http://localhost:${server.address().port}/api`;

const tokenFor = (user) => jwt.sign({ id: user.id, username: user.username }, process.env.JWT_SECRET);
const as = { baher: tokenFor(users.baher), omar: tokenFor(users.omar), mod: tokenFor(users.mod) };

// Sends one request and returns { status, data }.
async function call(method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
}
const commentsPath = `/posts/${post.id}/comments`;

try {
  // ---------- GET ----------
  let r = await call('GET', commentsPath);
  check('GET works without login (200)', r.status === 200);
  check('GET returns all 11 comments as a flat list', r.data.length === 11);
  check('comments have id, not _id', r.data[0].id && r.data[0]._id === undefined);
  const best = r.data;
  check('Best puts 48↑/2↓ first', best[0].body.startsWith('This is a really clean'));

  const deleted = best.find((c) => c.isDeleted);
  check('deleted comment hides its author and text', deleted.author === null && deleted.body === '');
  const deep = best.find((c) => c.body.startsWith('Exactly. No base case'));
  check('depth comes from the path (5th level = depth 4)', deep.depth === 4);

  r = await call('GET', `${commentsPath}?sort=new`);
  check('New puts the newest first', r.data[0].body.startsWith('Just posted'));
  r = await call('GET', `${commentsPath}?sort=hot`);
  check('unknown sort → 400', r.status === 400);
  r = await call('GET', `/posts/${emptyPost.id}/comments`);
  check('post with no comments → []', r.status === 200 && r.data.length === 0);
  r = await call('GET', `/posts/${new mongoose.Types.ObjectId()}/comments`);
  check('post that does not exist → 404', r.status === 404);
  r = await call('GET', '/posts/not-an-id/comments');
  check('invalid post id → 400', r.status === 400 && r.data.message === 'Invalid id');

  // ---------- POST (create) ----------
  r = await call('POST', commentsPath, { body: { body: 'hello' } });
  check('create without login → 401', r.status === 401);
  r = await call('POST', commentsPath, { token: 'fake.token.here', body: { body: 'hello' } });
  check('create with a fake token → 401', r.status === 401);
  r = await call('POST', commentsPath, { token: as.baher, body: { body: '   ' } });
  check('empty comment → 400', r.status === 400 && r.data.message === 'Comment cannot be empty');
  r = await call('POST', commentsPath, { token: as.baher, body: { body: 'a'.repeat(10001) } });
  check('comment over 10000 chars → 400', r.status === 400);

  r = await call('POST', commentsPath, { token: as.baher, body: { body: '  My new comment  ' } });
  const top = r.data;
  check('create → 201', r.status === 201);
  check('author comes from the token', top.author.username === 'baher');
  check('body is trimmed, starts with 1 upvote, depth 0', top.body === 'My new comment' && top.upvotes === 1 && top.depth === 0);

  r = await call('POST', commentsPath, { token: as.omar, body: { body: 'A reply', parentId: top.id } });
  const reply = r.data;
  check('reply → 201 with the right parentId and depth 1', r.status === 201 && reply.parentId === top.id && reply.depth === 1);
  const stored = await mongoose.model('Comment').findById(reply.id);
  check('reply path = parent id + "/"', stored.path === `${top.id}/`);

  r = await call('POST', commentsPath, { token: as.omar, body: { body: 'x', parentId: deleted.id } });
  check('reply to a deleted comment → 400', r.status === 400);
  r = await call('POST', `/posts/${emptyPost.id}/comments`, { token: as.omar, body: { body: 'x', parentId: top.id } });
  check('parent from another post → 404', r.status === 404);
  r = await call('POST', commentsPath, { token: as.omar, body: { body: 'x', parentId: new mongoose.Types.ObjectId() } });
  check('parent that does not exist → 404', r.status === 404);

  const postNow = await mongoose.model('Post').findById(post.id);
  check('post.commentCount went up by 2', postNow.commentCount === 13);

  // ---------- PUT (edit) ----------
  r = await call('PUT', `/comments/${top.id}`, { token: as.omar, body: { body: 'hacked' } });
  check("edit someone else's comment → 403", r.status === 403);
  r = await call('PUT', `/comments/${top.id}`, { token: as.baher, body: { body: 'Edited text' } });
  check('edit your own → 200, isEdited', r.status === 200 && r.data.body === 'Edited text' && r.data.isEdited);
  r = await call('PUT', `/comments/${new mongoose.Types.ObjectId()}`, { token: as.baher, body: { body: 'x' } });
  check('edit a comment that does not exist → 404', r.status === 404);

  // ---------- DELETE ----------
  r = await call('DELETE', `/comments/${top.id}`, { token: as.omar });
  check("delete someone else's comment → 403", r.status === 403);
  r = await call('DELETE', `/comments/${top.id}`, { token: as.baher });
  check('delete your own → 200, [deleted], no author, no text', r.status === 200 && r.data.isDeleted && r.data.author === null && r.data.body === '');
  const inDb = await mongoose.model('Comment').findById(top.id);
  check('the text is really erased in the database', inDb.body === '');
  r = await call('PUT', `/comments/${top.id}`, { token: as.baher, body: { body: 'back' } });
  check('edit after delete → 400', r.status === 400);
  r = await call('GET', commentsPath);
  check('the reply is still there after its parent was deleted', r.data.some((c) => c.id === reply.id));

  // ---------- POST /remove (moderator) ----------
  r = await call('POST', `/comments/${reply.id}/remove`, { token: as.omar });
  check('remove as a normal user (even the author) → 403', r.status === 403);
  r = await call('POST', `/comments/${reply.id}/remove`, { token: as.mod });
  check('remove as moderator → 200, [removed]', r.status === 200 && r.data.isRemoved && r.data.body === '');

  // ---------- other ----------
  r = await call('GET', '/nothing-here');
  check('unknown URL → 404 JSON', r.status === 404 && r.data.message === 'Not found');
} finally {
  server.close();
  await mongoose.disconnect();
  await mongo.stop();
}

console.log(failed === 0 ? '\nAll checks passed.' : `\n${failed} check(s) failed.`);
process.exit(failed === 0 ? 0 : 1);
