import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import {
  getNotificationsHandler,
  getUnreadCountHandler,
  markAsReadHandler,
  markAllAsReadHandler,
} from '../controllers/notification.controller.js';

const router = Router();

// All notification routes require authentication
router.use(authenticate);

router.get('/', getNotificationsHandler);
router.get('/unread-count', getUnreadCountHandler);
router.patch('/read-all', markAllAsReadHandler);
router.patch('/:id/read', markAsReadHandler);

export default router;

