import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import { emitToUser } from './socket.service.js';

/**
 * Persist a notification in MongoDB and emit a realtime socket event to the recipient
 * @param {Object} params
 * @param {string|mongoose.Types.ObjectId} params.recipient - User ID of recipient
 * @param {string} params.type - One of NOTIFICATION_TYPES
 * @param {string} params.title - Notification title
 * @param {string} params.message - Notification description
 * @param {Object} [params.data] - Additional contextual metadata
 * @param {string|mongoose.Types.ObjectId} [params.relatedBooking] - Optional Booking ID
 * @param {string|mongoose.Types.ObjectId} [params.relatedNegotiation] - Optional Negotiation ID
 * @returns {Promise<Notification>}
 */
export const createAndSendNotification = async ({
  recipient,
  type,
  title,
  message,
  data = {},
  relatedBooking = null,
  relatedNegotiation = null,
}) => {
  // 1. Persist notification in database first
  const notification = new Notification({
    recipient,
    type,
    title,
    message,
    data,
    relatedBooking,
    relatedNegotiation,
    isRead: false,
  });

  await notification.save();

  // 2. Fetch fresh unread count for the recipient
  let unreadCount = 1;
  try {
    unreadCount = await Notification.countDocuments({
      recipient,
      isRead: false,
    });
  } catch (err) {
    // Non-fatal fallback
  }

  // 3. Emit realtime event to recipient's private room
  try {
    const payload = {
      notification: {
        _id: notification._id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        data: notification.data,
        relatedBooking: notification.relatedBooking,
        relatedNegotiation: notification.relatedNegotiation,
        isRead: notification.isRead,
        createdAt: notification.createdAt,
      },
      unreadCount,
    };

    emitToUser(recipient.toString(), 'notification:new', payload);
    emitToUser(recipient.toString(), 'notification:count', { unreadCount });
  } catch (socketErr) {
    console.error('⚠️ [Socket.IO] Non-fatal notification emit error:', socketErr.message);
  }

  return notification;
};

/**
 * Retrieve paginated notifications for a specific user
 * @param {string|mongoose.Types.ObjectId} userId
 * @param {Object} options
 * @param {number} [options.page=1]
 * @param {number} [options.limit=20]
 * @param {boolean} [options.unreadOnly=false]
 * @returns {Promise<{ notifications: Notification[], total: number, page: number, totalPages: number, unreadCount: number }>}
 */
export const getUserNotifications = async (userId, options = {}) => {
  const page = Math.max(1, parseInt(options.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(options.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const query = { recipient: userId };
  if (options.unreadOnly === true || options.unreadOnly === 'true') {
    query.isRead = false;
  }

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('relatedBooking', 'status startTime endTime totalPrice')
      .populate('relatedNegotiation', 'status proposedHourlyRate agreedHourlyRate')
      .lean(),
    Notification.countDocuments(query),
    Notification.countDocuments({ recipient: userId, isRead: false }),
  ]);

  return {
    notifications,
    total,
    page,
    totalPages: Math.ceil(total / limit) || 1,
    unreadCount,
  };
};

/**
 * Get count of unread notifications for a user
 * @param {string|mongoose.Types.ObjectId} userId
 * @returns {Promise<number>}
 */
export const getUnreadCount = async (userId) => {
  return await Notification.countDocuments({
    recipient: userId,
    isRead: false,
  });
};

/**
 * Mark a single notification as read with ownership validation
 * @param {string|mongoose.Types.ObjectId} notificationId
 * @param {string|mongoose.Types.ObjectId} userId
 * @returns {Promise<Notification>}
 */
export const markNotificationAsRead = async (notificationId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(notificationId)) {
    const error = new Error('Invalid notification ID format');
    error.statusCode = 400;
    throw error;
  }

  const notification = await Notification.findById(notificationId);
  if (!notification) {
    const error = new Error('Notification not found');
    error.statusCode = 404;
    throw error;
  }

  if (notification.recipient.toString() !== userId.toString()) {
    const error = new Error('Access denied: You do not own this notification');
    error.statusCode = 403;
    throw error;
  }

  if (!notification.isRead) {
    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();
  }

  const unreadCount = await getUnreadCount(userId);

  // Emit read event to user's private room
  emitToUser(userId.toString(), 'notification:read', {
    notificationId: notification._id,
    unreadCount,
  });
  emitToUser(userId.toString(), 'notification:count', { unreadCount });

  return notification;
};

/**
 * Mark all unread notifications as read for a user
 * @param {string|mongoose.Types.ObjectId} userId
 * @returns {Promise<{ success: boolean, modifiedCount: number }>}
 */
export const markAllNotificationsAsRead = async (userId) => {
  const result = await Notification.updateMany(
    { recipient: userId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  // Emit all_read event to user's private room
  emitToUser(userId.toString(), 'notification:all_read', {
    unreadCount: 0,
    modifiedCount: result.modifiedCount,
  });
  emitToUser(userId.toString(), 'notification:count', { unreadCount: 0 });

  return {
    success: true,
    modifiedCount: result.modifiedCount,
  };
};

export default {
  createAndSendNotification,
  getUserNotifications,
  getUnreadCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
};

