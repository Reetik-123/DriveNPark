import { Router } from 'express';
import {
  initiatePayment,
  processPayment,
  retryPayment,
  getMyPayments,
  getPaymentById,
} from '../controllers/payment.controller.js';
import { authenticate, authorizeRoles } from '../middleware/auth.middleware.js';

const router = Router();

// Finder Payment Operations (strictly requires authentication)
router.post('/initiate', authenticate, authorizeRoles('FINDER'), initiatePayment);
router.post('/process', authenticate, authorizeRoles('FINDER'), processPayment);
router.post('/:id/retry', authenticate, authorizeRoles('FINDER'), retryPayment);
router.get('/my', authenticate, authorizeRoles('FINDER'), getMyPayments);

// Detail lookup: Authenticated finder (own payment) or Admin
router.get('/:id', authenticate, getPaymentById);

export default router;

