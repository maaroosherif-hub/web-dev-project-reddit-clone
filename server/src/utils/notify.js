import Notification from '../models/Notification.js';
import { sendToUser } from '../socket.js';

// What the website needs to show one notification and link to it.
// The notification must be populated (see POPULATE).
export const POPULATE = [
  { path: 'actor', select: 'username avatarUrl' },
  { path: 'post', select: 'title' },
  { path: 'community', select: 'name' },
];

export function toNotificationJSON(n) {
  return {
    id: n.id,
    type: n.type,
    actor: n.actor ? { id: n.actor.id, username: n.actor.username, avatarUrl: n.actor.avatarUrl } : null,
    post: n.post ? { id: n.post.id, title: n.post.title } : null,
    commentId: n.comment ? n.comment.toString() : null,
    community: n.community ? { name: n.community.name } : null,
    count: n.count,
    readAt: n.readAt,
    createdAt: n.createdAt,
    updatedAt: n.updatedAt,
  };
}

// Saves a notification and pushes it live (the chat's socket room "user:<id>").
// Never throws: if it fails, the comment / vote / ban still worked, only the notification is lost.
//   notify({ user, type, actor, post, comment, community })
export async function notify({ user, actor, ...fields }) {
  if (!user || String(user) === String(actor)) return; // never notify yourself
  try {
    const notification = await Notification.create({ user, actor, ...fields });
    await send(notification);
  } catch (err) {
    console.warn(`Notification not sent (${fields.type}): ${err.message}`);
  }
}

// An upvote on a post: adds to the post's unread "upvoted" notification, or starts a new one.
// So 20 upvotes make one notification ("20 upvotes"), not 20.
export async function notifyUpvote({ post, actor }) {
  if (!post.author || String(post.author) === String(actor)) return;
  try {
    const notification = await Notification.findOneAndUpdate(
      { user: post.author, type: 'post_upvoted', post: post._id, readAt: null },
      {
        $inc: { count: 1 },
        $set: { actor }, // show the latest voter
        $setOnInsert: { community: post.community },
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: false }
    );
    await send(notification);
  } catch (err) {
    console.warn(`Notification not sent (post_upvoted): ${err.message}`);
  }
}

async function send(notification) {
  await notification.populate(POPULATE);
  sendToUser(notification.user.toString(), 'notification:new', toNotificationJSON(notification));
}
