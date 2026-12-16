import { Router } from 'express';
import { getHealthStatus } from '../controllers/health.controller.js';

const router = Router();

/**
 * @route   GET /api/health
 * @desc    Get API operational and database connection status
 * @access  Public
 */
router.get('/health', getHealthStatus);

export default router;

