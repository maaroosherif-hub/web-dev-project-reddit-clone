// Run with: npm run test:tree
import { buildCommentTree } from '../client/src/utils/buildCommentTree.js';

// A flat list, the way the API will send it.
const comments = [
  { id: 'c1', parentId: null, body: 'Great post!' },
  { id: 'c2', parentId: 'c1', body: 'Agreed' },
  { id: 'c3', parentId: 'c2', body: 'Same here' },
  { id: 'c4', parentId: null, body: 'I disagree' },
  { id: 'c5', parentId: 'c1', body: 'Why?' },
  { id: 'c6', parentId: 'missing', body: 'My parent was not loaded' },
];

const tree = buildCommentTree(comments);

// Print the tree with indentation, using the same recursion CommentTree will use.
function printTree(nodes, depth = 0) {
  for (const node of nodes) {
    console.log(`${'    '.repeat(depth)}${node.id}: ${node.body}`);
    printTree(node.replies, depth + 1);
  }
}

printTree(tree);

// Simple checks: print PASS or FAIL.
const check = (name, condition) => console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}`);
console.log('');
check('3 top-level comments (c1, c4, orphan c6)', tree.length === 3);
check('c1 has 2 replies in order (c2, c5)', tree[0].replies.map((r) => r.id).join() === 'c2,c5');
check('c3 is nested under c2', tree[0].replies[0].replies[0].id === 'c3');
check('original data not changed', comments[0].replies === undefined);
