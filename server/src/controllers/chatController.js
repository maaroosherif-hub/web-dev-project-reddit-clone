import mongoose from 'mongoose';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { httpError } from '../utils/httpError.js';
import { sendToUser } from '../socket.js';

const CHATS_PER_PAGE = 20;
const MESSAGES_PER_PAGE = 30;

// ---------------- helpers ----------------

// The other person in a chat, as { id, username, avatarUrl }.
// Needs the participants populated. A deleted account shows as [deleted].
function otherUserOf(conversation, myId) {
  const other = conversation.participants.find((user) => user && user.id !== myId);
  if (!other) return { id: '', username: '[deleted]', avatarUrl: '' };
  return { id: other.id, username: other.username, avatarUrl: other.avatarUrl };
}

// One row of the inbox.
function toChatSummary(conversation, myId, unreadCount) {
  return {
    id: conversation.id,
    otherUser: otherUserOf(conversation, myId),
    lastMessage: conversation.lastMessage?.createdAt ? conversation.lastMessage : null,
    unreadCount,
    updatedAt: conversation.updatedAt,
  };
}

// Messages sent TO me in these chats that I haven't read yet, as { chatId: count }.
async function countUnread(conversationIds, myId) {
  const rows = await Message.aggregate([
    {
      $match: {
        conversation: { $in: conversationIds },
        sender: { $ne: new mongoose.Types.ObjectId(myId) },
        readAt: null,
      },
    },
    { $group: { _id: '$conversation', count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((row) => [row._id.toString(), row.count]));
}

// Loads a chat and makes sure I'm in it.
// 404 if it doesn't exist, 403 if it's someone else's chat.
async function findMyConversation(conversationId, myId) {
  const conversation = await Conversation.findById(conversationId).populate('participants', 'username avatarUrl');
  if (!conversation) throw httpError(404, 'Chat not found');

  const ids = conversation.populated('participants').map((id) => id.toString());
  if (!ids.includes(myId)) throw httpError(403, "This isn't your chat");

  return conversation;
}

// ---------------- routes ----------------

// GET /api/chats?page=1   my inbox, the most recently active chat first
export async function getChats(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);

    // Ask for one extra: if it comes back, there is another page.
    const found = await Conversation.find({ participants: req.user.id })
      .sort({ updatedAt: -1, _id: -1 })
      .skip((page - 1) * CHATS_PER_PAGE)
      .limit(CHATS_PER_PAGE + 1)
      .populate('participants', 'username avatarUrl');

    const pageChats = found.slice(0, CHATS_PER_PAGE);
    const unread = await countUnread(pageChats.map((c) => c._id), req.user.id);

    res.json({
      chats: pageChats.map((c) => toChatSummary(c, req.user.id, unread[c.id] ?? 0)),
      page,
      hasMore: found.length > CHATS_PER_PAGE,
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/chats/unread-count   the number on the navbar's chat icon
export async function getUnreadCount(req, res, next) {
  try {
    const myChatIds = await Conversation.find({ participants: req.user.id }).distinct('_id');
    const count = await Message.countDocuments({
      conversation: { $in: myChatIds },
      sender: { $ne: req.user.id },
      readAt: null,
    });
    res.json({ count });
  } catch (err) {
    next(err);
  }
}

// POST /api/chats   body: { username }
// Opens my chat with this user. Makes it the first time, returns the same one after that.
export async function startChat(req, res, next) {
  try {
    const username = String(req.body?.username ?? '').trim().toLowerCase().replace(/^u\//, '');
    if (!username) throw httpError(400, 'Who do you want to message?');

    const other = await User.findOne({ username });
    if (!other) throw httpError(404, 'User not found');
    if (other.id === req.user.id) throw httpError(400, "You can't message yourself");

    const key = Conversation.keyFor(req.user.id, other.id);

    // upsert = find it, or create it if it's not there, in one step.
    // Two clicks at the same moment can't make two chats: the key is unique.
    let conversation;
    try {
      conversation = await Conversation.findOneAndUpdate(
        { key },
        { $setOnInsert: { key, participants: [req.user.id, other.id] } },
        { upsert: true, returnDocument: 'after' }
      );
    } catch (err) {
      if (err.code !== 11000) throw err;
      conversation = await Conversation.findOne({ key }); // the other click made it first
    }

    await conversation.populate('participants', 'username avatarUrl');
    const unread = await countUnread([conversation._id], req.user.id);
    res.json(toChatSummary(conversation, req.user.id, unread[conversation.id] ?? 0));
  } catch (err) {
    next(err);
  }
}

// GET /api/chats/:id   one chat's header (who it's with)
export async function getChat(req, res, next) {
  try {
    const conversation = await findMyConversation(req.params.id, req.user.id);
    const unread = await countUnread([conversation._id], req.user.id);
    res.json(toChatSummary(conversation, req.user.id, unread[conversation.id] ?? 0));
  } catch (err) {
    next(err);
  }
}

// GET /api/chats/:id/messages?before=<messageId>
// 30 messages, oldest to newest. Without "before": the newest 30.
// With "before": the 30 just older than that message ("Load older messages").
export async function getMessages(req, res, next) {
  try {
    const conversation = await findMyConversation(req.params.id, req.user.id);

    const filter = { conversation: conversation.id };
    if (req.query.before) {
      if (!mongoose.isValidObjectId(req.query.before)) throw httpError(400, 'Invalid id');
      filter._id = { $lt: req.query.before };
    }

    // Newest first so limit() keeps the right ones, plus one extra to know if there are more.
    const found = await Message.find(filter)
      .sort({ _id: -1 })
      .limit(MESSAGES_PER_PAGE + 1);

    const messages = found.slice(0, MESSAGES_PER_PAGE).reverse(); // oldest → newest for the screen
    res.json({ messages, hasMore: found.length > MESSAGES_PER_PAGE });
  } catch (err) {
    next(err);
  }
}

// POST /api/chats/:id/messages   body: { body }
export async function sendMessage(req, res, next) {
  try {
    const conversation = await findMyConversation(req.params.id, req.user.id);
    const other = otherUserOf(conversation, req.user.id);
    if (!other.id) throw httpError(400, 'This account was deleted');

    const message = await Message.create({
      conversation: conversation.id,
      sender: req.user.id,
      body: req.body?.body,
    });

    // Keep a copy in the chat for the inbox. save() also moves updatedAt,
    // which puts this chat at the top of both inboxes.
    conversation.lastMessage = { body: message.body, sender: message.sender, createdAt: message.createdAt };
    await conversation.save();

    // Live updates. Both people get the message (my other tabs too).
    // Each gets their own inbox row, because the unread count is different for each.
    const theirUnread = await countUnread([conversation._id], other.id);
    sendToUser(req.user.id, 'message:new', { conversationId: conversation.id, message });
    sendToUser(other.id, 'message:new', { conversationId: conversation.id, message });
    sendToUser(req.user.id, 'conversation:updated', toChatSummary(conversation, req.user.id, 0));
    sendToUser(other.id, 'conversation:updated', toChatSummary(conversation, other.id, theirUnread[conversation.id] ?? 0));

    res.status(201).json(message);
  } catch (err) {
    next(err);
  }
}

// POST /api/chats/:id/read   I opened the chat: mark the other person's messages as read.
export async function markRead(req, res, next) {
  try {
    const conversation = await findMyConversation(req.params.id, req.user.id);
    const readAt = new Date();

    const result = await Message.updateMany(
      { conversation: conversation.id, sender: { $ne: req.user.id }, readAt: null },
      { readAt }
    );

    // Tell the sender their messages were seen (only if something changed).
    if (result.modifiedCount > 0) {
      const other = otherUserOf(conversation, req.user.id);
      sendToUser(other.id, 'messages:read', { conversationId: conversation.id, readAt });
    }
    // My other tabs: this chat has nothing unread now.
    sendToUser(req.user.id, 'conversation:updated', toChatSummary(conversation, req.user.id, 0));

    res.json({ conversationId: conversation.id, readCount: result.modifiedCount });
  } catch (err) {
    next(err);
  }
}
