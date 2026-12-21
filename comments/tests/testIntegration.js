// Run with (from the comments folder):  npm run test:integration
//
// Tests the comments code INSIDE the team's server (server/src): Taher's
// Community and Ban, Omar's Post, Team 2's User and real login (JWT tokens),
// on a temporary in-memory MongoDB.
// Nothing touches the real database.
//
// The team's mongoose is imported from server/src, so the models it registers
// and the connection we open are the same ones.
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from '../../server/src/config/mongoose.js';

process.env.MONGOMS_DOWNLOAD_DIR ||= fileURLToPath(new URL('../node_modules/.cache/mongodb-memory-server', import.meta.url));
delete process.env.DEV_USER_ID; // "logged out" must really be logged out
process.env.JWT_SECRET = 'test-secret';

await import('../../server/src/models/Post.js');
const { default: app } = await import('../../server/src/app.js');
const Community = mongoose.model('Community');
const Ban = mongoose.model('Ban');
const Post = mongoose.model('Post');
const Comment = mongoose.model('Comment');
const User = mongoose.model('User');
const { signToken } = await import('../../server/src/utils/token.js');

let failed = 0;
const check = (name, condition) => {
  if (!condition) failed++;
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}`);
};

// ---------- a fake AI service (flags "idiot") ----------
const fakeAi = http.createServer((req, res) => {
  let raw = '';
  req.on('data', (c) => (raw += c));
  req.on('end', () => {
    const { body } = JSON.parse(raw);
    const flagged = body.includes('idiot');
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ flagged, rule: flagged ? 'Be respectful' : null, reason: flagged ? 'Insult.' : '', source: 'ai' }));
  });
});
await new Promise((r) => fakeAi.listen(0, r));
process.env.AI_URL = `http://localhost:${fakeAi.address().port}`;

// ---------- data: Taher's and Omar's documents ----------
const mongo = await MongoMemoryServer.create();
await mongoose.connect(mongo.getUri());

// Real users (Team 2's model) and real login tokens for them.
async function makeUser(username) {
  const user = await User.create({ username, email: `${username}@test.com`, passwordHash: 'x' });
  return { id: user.id, token: signToken(user) };
}
const mod = await makeUser('webdev_mod'); // the community's creator = its moderator
const baher = await makeUser('baher');
const omar = await makeUser('omar');
const banned = await makeUser('spammer');

const community = await Community.create({
  name: 'webdev',
  creator: mod.id,
  rules: [{ title: 'Be respectful', description: 'No insults.' }],
});
await Ban.create({ user: banned.id, community: community._id, bannedBy: mod.id, reason: 'spam' });
const postFields = { type: 'text', community: community._id, author: omar.id };
const post = await Post.create({ ...postFields, title: 'A post' });
const removedPost = await Post.create({ ...postFields, title: 'Removed post', isRemoved: true });

const server = app.listen(0);
const BASE = `http://localhost:${server.address().port}/api`;

// Sends one request as a user, with their real login token. user null = logged out.
// extraHeaders lets a test send something else (a fake token, a spoofed x-user-id).
async function call(method, path, user, body, extraHeaders = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(user ? { Authorization: `Bearer ${user.token}` } : {}), ...extraHeaders },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
}
const commentsOf = (p) => `/posts/${p._id}/comments`;
async function waitFor(condition, ms = 3000) {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 50))) {
    if (await condition()) return true;
  }
  return false;
}

try {
  // ---------- read ----------
  let r = await call('GET', commentsOf(post), null);
  check('logged out can read', r.status === 200 && r.data.length === 0);
  r = await call('GET', commentsOf(post), null, undefined, { Authorization: 'Bearer not.a.real.token' });
  check('reading with a broken token = read as a guest (200)', r.status === 200);
  r = await call('GET', '/posts/not-an-id/comments', null);
  check('invalid post id → 400 (team error handler)', r.status === 400 && r.data.message === 'Invalid id');

  // ---------- create ----------
  r = await call('POST', commentsOf(post), null, { body: 'hi' });
  check('create logged out → 401', r.status === 401);
  r = await call('POST', commentsOf(post), null, { body: 'hi' }, { 'x-user-id': baher.id });
  check('SECURITY: a spoofed x-user-id header no longer logs you in → 401', r.status === 401);
  r = await call('POST', commentsOf(post), null, { body: 'hi' }, { Authorization: 'Bearer fake.token.here' });
  check('a fake token → 401', r.status === 401);
  r = await call('POST', commentsOf(post), baher, { body: '  Great post  ' });
  const top = r.data;
  check('create → 201, trimmed, 1 upvote, my vote', r.status === 201 && top.body === 'Great post' && top.upvotes === 1 && top.myVote === 1);
  check('author shows the real username (Team 2 User model)', top.author.id === baher.id && top.author.username === 'baher');
  check("Omar's post commentCount goes up", (await Post.findById(post._id)).commentCount === 1);

  r = await call('POST', commentsOf(post), omar, { body: 'A reply', parentId: top.id });
  const reply = r.data;
  check('reply → depth 1', r.status === 201 && reply.depth === 1 && reply.parentId === top.id);

  r = await call('POST', commentsOf(post), banned, { body: 'let me in' });
  check('banned user cannot comment (Taher isBanned) → 403', r.status === 403);
  r = await call('POST', commentsOf(removedPost), baher, { body: 'hello?' });
  check('removed post accepts no new comments → 400', r.status === 400);
  r = await call('GET', commentsOf(removedPost), null);
  check('…but its comments can still be read', r.status === 200);

  // ---------- votes ----------
  r = await call('POST', `/comments/${top.id}/vote`, omar, { value: -1 });
  check('vote works', r.status === 200 && r.data.downvotes === 1 && r.data.myVote === -1);
  r = await call('POST', `/comments/${top.id}/vote`, banned, { value: 1 });
  check('banned user cannot vote → 403', r.status === 403);
  r = await call('GET', commentsOf(post), omar);
  check('GET shows my vote', r.data.find((c) => c.id === top.id).myVote === -1);

  // ---------- edit / delete ----------
  r = await call('PUT', `/comments/${top.id}`, omar, { body: 'hijack' });
  check("editing someone else's comment → 403", r.status === 403);
  r = await call('PUT', `/comments/${top.id}`, baher, { body: 'Great post, edited' });
  check('author edits → isEdited', r.status === 200 && r.data.isEdited === true);

  // ---------- moderators = community creator (Taher canModerate) ----------
  r = await call('POST', `/comments/${reply.id}/remove`, baher, {});
  check('non-moderator remove → 403', r.status === 403);
  r = await call('POST', commentsOf(post), omar, { body: 'you idiot' });
  const rude = r.data;
  check('AI flags in the background', await waitFor(async () => (await Comment.findById(rude.id)).isFlagged));
  r = await call('GET', commentsOf(post), mod);
  check('the creator (mod) sees the flag', r.data.find((c) => c.id === rude.id).isFlagged === true);
  r = await call('GET', commentsOf(post), baher);
  check('a normal user does not', r.data.find((c) => c.id === rude.id).isFlagged === false);
  r = await call('POST', `/comments/${rude.id}/remove`, mod, {});
  check('the creator removes it → [removed], flag cleared', r.status === 200 && r.data.isRemoved && !r.data.isFlagged);

  r = await call('DELETE', `/comments/${reply.id}`, omar);
  check('author deletes → author hidden', r.status === 200 && r.data.isDeleted && r.data.author === null);

  // ---------- load more ----------
  r = await call('GET', `/comments/${top.id}/replies`, null);
  check('replies endpoint works', r.status === 200 && r.data.length === 1);

  // ---------- Best sort: no upvotes ties at Wilson 0, then the score decides ----------
  const sortPost = await Post.create({ ...postFields, title: 'Sort test' });
  r = await call('POST', commentsOf(sortPost), baher, { body: 'older, score 0' });
  const zero = r.data;
  r = await call('POST', commentsOf(sortPost), omar, { body: 'newer, score -1' });
  const minusOne = r.data;
  await call('POST', `/comments/${zero.id}/vote`, baher, { value: 0 }); // take back the auto-upvote → 0
  await call('POST', `/comments/${minusOne.id}/vote`, omar, { value: -1 }); // → -1
  r = await call('GET', `${commentsOf(sortPost)}?sort=best`, null);
  check('Best: score 0 comes before a newer -1 (tie at Wilson 0)', r.data.map((c) => c.id).join() === [zero.id, minusOne.id].join());

  // ---------- other teams' routes still work ----------
  r = await call('GET', '/health', null);
  check('/api/health still answers', r.status === 200 && r.data.ok === true);
  r = await call('GET', '/nothing-here', null);
  check('unknown /api URL → 404 JSON', r.status === 404);
} finally {
  server.close();
  fakeAi.close();
  await mongoose.disconnect();
  await mongo.stop();
}

console.log(failed ? `\n${failed} check(s) failed.` : '\nAll checks passed.');
process.exit(failed ? 1 : 0);
