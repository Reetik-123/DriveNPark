import { Router } from 'express';
import {
  submitAppealHandler,
  getMyAppealsHandler,
} from '../controllers/safety.controller.js';
import { authenticateAllowSuspended } from '../middleware/auth.middleware.js';

const router = Router();

// Permit suspended users to access appeal submission and status endpoints
router.use(authenticateAllowSuspended);

router.post('/', submitAppealHandler);
router.get('/my', getMyAppealsHandler);

export default router;

