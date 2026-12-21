import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getNotifications, getUnreadCount, markRead, markAllRead } from '../controllers/notificationController.js';

const router = Router();

// Notifications are private, so every route needs a login.
router.use(requireAuth);

router.get('/', getNotifications); // GET  /api/notifications?page=1
router.get('/unread-count', getUnreadCount); // GET  /api/notifications/unread-count
router.post('/read-all', markAllRead); // POST /api/notifications/read-all
router.post('/:id/read', markRead); // POST /api/notifications/:id/read

export default router;
