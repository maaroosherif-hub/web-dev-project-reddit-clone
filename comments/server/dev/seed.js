// ============================================================================
// PRACTICE ONLY. Fills an empty database with users, a community, two posts
// and the same sample thread as the frontend mock, so the real API shows
// the same comments you're used to.
// ============================================================================
import mongoose from 'mongoose';

const HOUR = 60 * 60 * 1000;
const hoursAgo = (h) => new Date(Date.now() - h * HOUR);

export async function seed() {
  const User = mongoose.model('User');
  const Community = mongoose.model('Community');
  const Post = mongoose.model('Post');
  const Comment = mongoose.model('Comment');

  const [baher, omar, taher, joe, mod] = await User.create([
    { username: 'baher' },
    { username: 'omar' },
    { username: 'taher' },
    { username: 'joe' },
    { username: 'webdev_mod' },
  ]);

  const community = await Community.create({ name: 'webdev', moderators: [mod._id] });
  const post = await Post.create({ title: 'How I finally understood recursion', community: community._id, author: omar._id });
  const emptyPost = await Post.create({ title: 'A post with no comments', community: community._id, author: omar._id });

  // [key, parentKey, author, body, upvotes, downvotes, hoursAgo, extra]
  const rows = [
    ['c1', null, omar, 'This is a really clean way to explain recursion. The tree example finally made it click for me.', 48, 2, 5],
    ['c2', 'c1', taher, 'Same. Drawing the call stack helped me too.', 12, 0, 4],
    ['c3', 'c2', baher, 'Agreed, once you see each call waiting for the one below it, it makes sense.', 5, 0, 3],
    ['c4', 'c3', joe, 'And the base case is just the bottom of the stack.', 3, 0, 2.5],
    ['c5', 'c4', omar, 'Exactly. No base case means the stack never stops growing.', 2, 0, 2],
    ['c6', 'c1', joe, 'Does this work for really deep threads though?', 4, 1, 3.5],
    ['c7', null, taher, 'First!', 2, 0, 6],
    ['c8', null, joe, '', 9, 3, 4.5, { isDeleted: true }],
    ['c9', 'c8', baher, 'Replying to a deleted comment still works, and this reply stays visible.', 6, 0, 4],
    ['c10', null, omar, '', 0, 7, 1, { isRemoved: true }],
    ['c11', null, baher, 'Just posted this one, it has very few votes so Best puts it low and New puts it on top.', 1, 0, 0.2],
  ];

  // Parents come before their replies in the list, so each parent already exists.
  const created = {};
  for (const [key, parentKey, author, body, upvotes, downvotes, hours, extra] of rows) {
    const parent = parentKey ? created[parentKey] : null;
    const comment = new Comment({
      postId: post._id,
      parentId: parent?._id ?? null,
      path: parent ? `${parent.path}${parent.id}/` : '',
      author: author._id,
      body,
      upvotes,
      downvotes,
      ...extra,
    });
    comment.createdAt = hoursAgo(hours); // pretend it was written earlier
    await comment.save({ timestamps: false }); // keep our createdAt
    created[key] = comment;
  }
  await Post.updateOne({ _id: post._id }, { commentCount: rows.length });

  return { users: { baher, omar, taher, joe, mod }, post, emptyPost };
}
