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
const { users, post, emptyPost, busyPost } = await seed();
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

  // ---------- POST /vote ----------
  r = await call('POST', commentsPath, { token: as.omar, body: { body: 'Vote on me' } });
  const v = r.data;
  check('new comment: your own upvote is a real vote (myVote 1)', v.myVote === 1 && v.upvotes === 1);
  r = await call('GET', commentsPath, { token: as.omar });
  check('GET as the author shows myVote 1', r.data.find((c) => c.id === v.id).myVote === 1);
  r = await call('GET', commentsPath);
  check('GET logged out shows myVote 0', r.data.find((c) => c.id === v.id).myVote === 0);

  r = await call('POST', `/comments/${v.id}/vote`, { body: { value: 1 } });
  check('vote without login → 401', r.status === 401);
  r = await call('POST', `/comments/${v.id}/vote`, { token: as.baher, body: { value: 2 } });
  check('vote value 2 → 400', r.status === 400);
  r = await call('POST', `/comments/${v.id}/vote`, { token: as.baher, body: { value: '1' } });
  check('vote value "1" (a string) → 400', r.status === 400);
  r = await call('POST', `/comments/${new mongoose.Types.ObjectId()}/vote`, { token: as.baher, body: { value: 1 } });
  check('vote on a comment that does not exist → 404', r.status === 404);

  r = await call('POST', `/comments/${v.id}/vote`, { token: as.baher, body: { value: 1 } });
  check('upvote → 2 up, myVote 1', r.status === 200 && r.data.upvotes === 2 && r.data.myVote === 1);
  r = await call('POST', `/comments/${v.id}/vote`, { token: as.baher, body: { value: 1 } });
  check('same upvote again does NOT count twice', r.data.upvotes === 2);
  r = await call('POST', `/comments/${v.id}/vote`, { token: as.baher, body: { value: -1 } });
  check('switch to downvote → 1 up, 1 down', r.data.upvotes === 1 && r.data.downvotes === 1 && r.data.myVote === -1);
  r = await call('POST', `/comments/${v.id}/vote`, { token: as.baher, body: { value: 0 } });
  check('take the vote back → 1 up, 0 down, myVote 0', r.data.upvotes === 1 && r.data.downvotes === 0 && r.data.myVote === 0);
  r = await call('POST', `/comments/${v.id}/vote`, { token: as.omar, body: { value: 0 } });
  check('author takes back their own upvote → 0 up', r.data.upvotes === 0);
  check('no vote documents left for that comment', (await mongoose.model('CommentVote').countDocuments({ comment: v.id })) === 0);

  const burst = await Promise.all(
    Array.from({ length: 5 }, () => call('POST', `/comments/${v.id}/vote`, { token: as.mod, body: { value: 1 } }))
  );
  check('5 upvotes at the same moment are all OK (200)', burst.every((b) => b.status === 200));
  const afterBurst = await mongoose.model('Comment').findById(v.id);
  check('...but count as ONE vote', afterBurst.upvotes === 1);

  r = await call('PUT', `/comments/${v.id}`, { token: as.omar, body: { body: 'Edited' } });
  check('edit reply keeps the viewer\'s myVote (0 here, omar took it back)', r.data.myVote === 0);

  // ---------- load more replies ----------
  r = await call('GET', `/posts/${busyPost.id}/comments`);
  const busy = r.data;
  const question = busy.find((c) => c.body === 'Reply with your first language!');
  const shownAnswers = busy.filter((c) => c.parentId === question.id);
  check('busy post: only the first 5 replies are sent', shownAnswers.length === 5);
  check('busy post: "3 more replies" on that comment', question.moreReplies === 3);
  check('busy post: nothing deeper than depth 4 is sent', busy.every((c) => c.depth <= 4));
  const level4 = busy.find((c) => c.body.startsWith('Level 4'));
  check('busy post: "2 more replies" at the bottom of the deep chain', level4.moreReplies === 2);
  check('busy post: 11 sent + 5 waiting = all 16', busy.length === 11 && busy.reduce((n, c) => n + c.moreReplies, 0) === 5);
  check('small thread: nothing is hidden', (await call('GET', commentsPath)).data.every((c) => c.moreReplies === 0));

  r = await call('GET', `/comments/${question.id}/replies`);
  check('load more → all 8 replies of that comment', r.status === 200 && r.data.length === 8);
  check('load more → still sorted Best (most upvoted first)', r.data[0].body === 'Mine was Python.');
  check('load more → nothing left to load (moreReplies 0)', r.data.every((c) => c.moreReplies === 0));
  r = await call('GET', `/comments/${level4.id}/replies`);
  check('load more on the deep chain → its 2 replies, deeper than level 4', r.data.length === 2 && r.data.every((c) => c.depth > 4));
  r = await call('GET', `/comments/${question.id}/replies?sort=new`);
  check('load more with sort=new → newest first', r.data[0].body === 'Mine was Ruby.');
  r = await call('GET', `/comments/${question.id}/replies?sort=hot`);
  check('load more with unknown sort → 400', r.status === 400);
  r = await call('GET', `/comments/${new mongoose.Types.ObjectId()}/replies`);
  check('load more for a comment that does not exist → 404', r.status === 404);
  r = await call('GET', '/comments/not-an-id/replies');
  check('load more with an invalid id → 400', r.status === 400);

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
