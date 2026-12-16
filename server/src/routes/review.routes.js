import { Router } from 'express';
import {
  createReviewHandler,
  getMyReviewsHandler,
  getListingReviewsHandler,
  getUserReviewsHandler,
  updateReviewHandler,
} from '../controllers/review.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

// Public routes for viewing reviews
router.get('/listing/:listingId', getListingReviewsHandler);
router.get('/user/:userId', getUserReviewsHandler);

// Authenticated routes for managing reviews
router.post('/', authenticate, createReviewHandler);
router.get('/my', authenticate, getMyReviewsHandler);
router.patch('/:id', authenticate, updateReviewHandler);

export default router;

