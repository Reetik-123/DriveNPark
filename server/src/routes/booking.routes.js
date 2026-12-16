import { Router } from 'express';
import {
  createBooking,
  getMyBookings,
  getMyBookingById,
  cancelMyBooking,
  completeMyBooking,
} from '../controllers/booking.controller.js';
import { authenticate, authorizeRoles } from '../middleware/auth.middleware.js';

const router = Router();

// Strictly enforce FINDER authentication and authorization on finder booking routes
router.use(authenticate, authorizeRoles('FINDER'));

// Finder Booking Routes
router.post('/', createBooking);
router.get('/my', getMyBookings);
router.get('/:id', getMyBookingById);
router.patch('/:id/cancel', cancelMyBooking);
router.patch('/:id/complete', completeMyBooking);

export default router;

