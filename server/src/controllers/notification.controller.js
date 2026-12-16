import {
  getUserNotifications,
  getUnreadCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from '../services/notification.service.js';

/**
 * @desc    Get paginated notifications for the authenticated user
 * @route   GET /api/notifications
 * @access  Private
 */
export const getNotificationsHandler = async (req, res, next) => {
  try {
    const result = await getUserNotifications(req.user._id, req.query);
    return res.status(200).json({
      success: true,
      count: result.notifications.length,
      ...result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get unread notification count for the authenticated user
 * @route   GET /api/notifications/unread-count
 * @access  Private
 */
export const getUnreadCountHandler = async (req, res, next) => {
  try {
    const unreadCount = await getUnreadCount(req.user._id);
    return res.status(200).json({
      success: true,
      unreadCount,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Mark a specific notification as read
 * @route   PATCH /api/notifications/:id/read
 * @access  Private
 */
export const markAsReadHandler = async (req, res, next) => {
  try {
    const notification = await markNotificationAsRead(req.params.id, req.user._id);
    return res.status(200).json({
      success: true,
      message: 'Notification marked as read.',
      notification,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Mark all unread notifications as read
 * @route   PATCH /api/notifications/read-all
 * @access  Private
 */
export const markAllAsReadHandler = async (req, res, next) => {
  try {
    const result = await markAllNotificationsAsRead(req.user._id);
    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read.',
      modifiedCount: result.modifiedCount,
    });
  } catch (err) {
    next(err);
  }
};

export default {
  getNotificationsHandler,
  getUnreadCountHandler,
  markAsReadHandler,
  markAllAsReadHandler,
};

