import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  getChats,
  getUnreadCount,
  startChat,
  getChat,
  getMessages,
  sendMessage,
  markRead,
} from '../controllers/chatController.js';

const router = Router();

// Chats are private, so every route needs a login.
router.use(requireAuth);

router.get('/', getChats); // GET  /api/chats?page=1             my inbox
router.get('/unread-count', getUnreadCount); // GET  /api/chats/unread-count  must come before '/:id'
router.post('/', startChat); // POST /api/chats  { username }     open (or make) a chat
router.get('/:id', getChat); // GET  /api/chats/:id              who the chat is with
router.get('/:id/messages', getMessages); // GET  /api/chats/:id/messages?before=<id>
router.post('/:id/messages', sendMessage); // POST /api/chats/:id/messages  { body }
router.post('/:id/read', markRead); // POST /api/chats/:id/read         mark as read

export default router;
