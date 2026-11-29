// Run with: npm run test:model
// Checks server/models/Comment.js WITHOUT a database:
// validate() runs the schema rules on a document in memory.
import mongoose from 'mongoose';
import Comment from '../server/models/Comment.js';

const check = (name, condition) => console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}`);
const id = () => new mongoose.Types.ObjectId();

// validate() throws when a rule fails. This helper returns the errors
// object (one key per failing field), or {} when everything is valid.
async function errorsOf(doc) {
  try {
    await doc.validate();
    return {};
  } catch (err) {
    return err.errors;
  }
}

// 1. A valid comment has no errors
const good = new Comment({ postId: id(), author: id(), body: 'Nice post' });
check('valid comment passes', Object.keys(await errorsOf(good)).length === 0);

// 2-4. body rules
const noBody = new Comment({ postId: id(), author: id() });
check('missing body fails', (await errorsOf(noBody)).body !== undefined);

const spaces = new Comment({ postId: id(), author: id(), body: '    ' });
check('body of only spaces fails (trim)', (await errorsOf(spaces)).body !== undefined);

const tooLong = new Comment({ postId: id(), author: id(), body: 'a'.repeat(10001) });
check('body over 10000 characters fails', (await errorsOf(tooLong)).body !== undefined);

// 5. postId and author are required
const orphanErrors = await errorsOf(new Comment({ body: 'hi' }));
check('missing postId fails', orphanErrors.postId !== undefined);
check('missing author fails', orphanErrors.author !== undefined);

// 6. defaults
check('parentId defaults to null', good.parentId === null);
check('upvotes and downvotes default to 0', good.upvotes === 0 && good.downvotes === 0);
check(
  'isDeleted, isRemoved, isEdited, isFlagged default to false',
  [good.isDeleted, good.isRemoved, good.isEdited, good.isFlagged].every((v) => v === false)
);
check('path defaults to empty string', good.path === '');

// 7. votes can't go negative
const negative = new Comment({ postId: id(), author: id(), body: 'x', upvotes: -1 });
check('negative upvotes fails', (await errorsOf(negative)).upvotes !== undefined);

// 8. timestamps
check('createdAt / updatedAt enabled', Comment.schema.path('createdAt') !== undefined);

// 9. index on { postId, path } for loading a thread fast
const hasIndex = Comment.schema
  .indexes()
  .some(([fields]) => fields.postId === 1 && fields.path === 1);
check('index on { postId: 1, path: 1 }', hasIndex);

// 10. API returns id, not _id (team rule)
const json = good.toJSON();
check('toJSON has id (as a string)', typeof json.id === 'string');
check('toJSON has no _id and no __v', !('_id' in json) && !('__v' in json));

// 16. A deleted or removed comment may have an empty body (its text is erased)
const deletedEmpty = new Comment({ postId: id(), author: id(), body: '', isDeleted: true });
check('deleted comment with empty body passes', Object.keys(await errorsOf(deletedEmpty)).length === 0);
const removedEmpty = new Comment({ postId: id(), author: id(), body: '', isRemoved: true });
check('removed comment with empty body passes', Object.keys(await errorsOf(removedEmpty)).length === 0);
