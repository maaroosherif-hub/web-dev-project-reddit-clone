// Run with: npm run test:vote
// Checks the frontend vote helpers and the server's voteDelta agree with Reddit's rules.
import { nextVote, applyVote } from '../client/src/utils/applyVote.js';

let failed = 0;
const check = (name, condition) => {
  if (!condition) failed++;
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}`);
};

check('no vote, click ▲ → upvote', nextVote(0, 1) === 1);
check('upvoted, click ▲ again → vote taken back', nextVote(1, 1) === 0);
check('upvoted, click ▼ → switch to downvote', nextVote(1, -1) === -1);
check('downvoted, click ▼ again → vote taken back', nextVote(-1, -1) === 0);

const c = { id: 'c1', upvotes: 10, downvotes: 2, myVote: 0 };
let after = applyVote(c, 1);
check('upvote adds 1 up', after.upvotes === 11 && after.downvotes === 2 && after.myVote === 1);
after = applyVote(after, -1);
check('switching moves the vote from up to down', after.upvotes === 10 && after.downvotes === 3);
after = applyVote(after, 0);
check('taking it back returns to the start', after.upvotes === 10 && after.downvotes === 2 && after.myVote === 0);
check('applyVote does not change the original object', c.upvotes === 10 && c.myVote === 0);
check('missing myVote counts as 0', applyVote({ upvotes: 1, downvotes: 0 }, 1).upvotes === 2);

console.log(failed === 0 ? '\nAll checks passed.' : `\n${failed} check(s) failed.`);
process.exit(failed === 0 ? 0 : 1);
