import { Router } from 'express';
import { authenticate, authorizeRoles } from '../middleware/auth.middleware.js';
import {
  createOfferHandler,
  getMyNegotiations,
  getIncomingNegotiations,
  getNegotiationDetails,
  acceptOfferHandler,
  counterOfferHandler,
  rejectOfferHandler,
  withdrawOfferHandler,
} from '../controllers/negotiation.controller.js';

const router = Router();

// All negotiation endpoints require authentication
router.use(authenticate);

// Finder routes
router.post('/', authorizeRoles('FINDER'), createOfferHandler);
router.get('/my', authorizeRoles('FINDER'), getMyNegotiations);
router.route('/:id/withdraw').patch(authorizeRoles('FINDER'), withdrawOfferHandler).post(authorizeRoles('FINDER'), withdrawOfferHandler);

// Provider routes
router.get('/incoming', authorizeRoles('PROVIDER'), getIncomingNegotiations);
router.route('/:id/counter').patch(authorizeRoles('PROVIDER'), counterOfferHandler).post(authorizeRoles('PROVIDER'), counterOfferHandler);

// Shared / Role-checked negotiation routes
router.get('/:id', getNegotiationDetails);
router.route('/:id/accept').patch(acceptOfferHandler).post(acceptOfferHandler);
router.route('/:id/reject').patch(rejectOfferHandler).post(rejectOfferHandler);

export default router;
