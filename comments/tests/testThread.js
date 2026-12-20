// Run with: npm run test:thread
// Checks limitThread: which comments are sent at first, and the "N more replies" counts.
import { limitThread, countDescendants } from '../server/utils/limitThread.js';

let failed = 0;
const check = (name, condition) => {
  if (!condition) failed++;
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}`);
};

// Tiny fake comments: only what limitThread reads (id, parentId, path).
const byId = {};
function c(id, parentId = null) {
  const parent = parentId ? byId[parentId] : null;
  byId[id] = { id, parentId, path: parent ? `${parent.path}${parent.id}/` : '' };
  return byId[id];
}

// A top comment with 7 replies; the first reply has 2 replies of its own.
const wide = [c('a'), ...['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7'].map((id) => c(id, 'a')), c('r1x', 'r1'), c('r1y', 'r1')];
let result = limitThread(wide, { replyLimit: 5, maxDepth: 5 });
const ids = result.visible.map((x) => x.id);
check('first 5 replies are shown', ['r1', 'r2', 'r3', 'r4', 'r5'].every((id) => ids.includes(id)));
check('replies 6 and 7 are hidden', !ids.includes('r6') && !ids.includes('r7'));
check('"2 more replies" on the top comment', result.moreReplies.get('a') === 2);
check('replies of a shown reply are shown too', ids.includes('r1x') && ids.includes('r1y'));
check('parents come before their replies', ids.indexOf('r1') < ids.indexOf('r1x'));

// A chain 7 levels deep.
const chain = [c('d0')];
for (let i = 1; i < 7; i++) chain.push(c(`d${i}`, `d${i - 1}`));
result = limitThread(chain, { replyLimit: 5, maxDepth: 5 });
check('only levels 0 to 4 are shown', result.visible.map((x) => x.id).join() === 'd0,d1,d2,d3,d4');
check('the hidden branch counts every comment in it (d5 + d6 = 2)', result.moreReplies.get('d4') === 2);

// A hidden reply that has its own replies counts them all.
const branch = [c('t'), ...['b1', 'b2'].map((id) => c(id, 't')), c('b2a', 'b2'), c('b2b', 'b2a')];
result = limitThread(branch, { replyLimit: 1, maxDepth: 5 });
check('hiding b2 hides its whole branch: 3 comments', result.moreReplies.get('t') === 3);

check('countDescendants uses the path', countDescendants(branch).get('b2') === 2 && countDescendants(branch).get('t') === 4);
check('small thread: nothing hidden', limitThread([c('solo')]).moreReplies.size === 0);

console.log(failed === 0 ? '\nAll checks passed.' : `\n${failed} check(s) failed.`);
process.exit(failed === 0 ? 0 : 1);
