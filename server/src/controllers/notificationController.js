import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import { httpError } from '../utils/httpError.js';
import { POPULATE, toNotificationJSON } from '../utils/notify.js';

const PER_PAGE = 20;

// GET /api/notifications?page=1   my notifications, newest first
export async function getNotifications(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);

    // Ask for one extra: if it comes back, there is another page.
    const found = await Notification.find({ user: req.user.id })
      .sort({ updatedAt: -1, _id: -1 })
      .skip((page - 1) * PER_PAGE)
      .limit(PER_PAGE + 1)
      .populate(POPULATE);

    res.json({
      notifications: found.slice(0, PER_PAGE).map(toNotificationJSON),
      page,
      hasMore: found.length > PER_PAGE,
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/notifications/unread-count   the number on the bell
export async function getUnreadCount(req, res, next) {
  try {
    const count = await Notification.countDocuments({ user: req.user.id, readAt: null });
    res.json({ count });
  } catch (err) {
    next(err);
  }
}

// POST /api/notifications/:id/read   I clicked it
export async function markRead(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw httpError(400, 'Invalid id');
    // Searching by user too: you can only mark your own notifications.
    const notification = await Notification.findOne({ _id: req.params.id, user: req.user.id });
    if (!notification) throw httpError(404, 'Notification not found');

    if (!notification.readAt) {
      notification.readAt = new Date();
      await notification.save({ timestamps: false }); // reading it shouldn't move it to the top
    }
    await notification.populate(POPULATE);
    res.json(toNotificationJSON(notification));
  } catch (err) {
    next(err);
  }
}

// POST /api/notifications/read-all   "Mark all as read"
export async function markAllRead(req, res, next) {
  try {
    const result = await Notification.updateMany(
      { user: req.user.id, readAt: null },
      { readAt: new Date() },
      { timestamps: false }
    );
    res.json({ readCount: result.modifiedCount });
  } catch (err) {
    next(err);
  }
}
