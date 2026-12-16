import { Router } from 'express';
import {
  submitComplaintHandler,
  submitIncidentHandler,
  getMyComplaintsHandler,
  getComplaintByIdHandler,
  getEvidenceAccessUrlHandler,
} from '../controllers/safety.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { uploadEvidenceMiddleware } from '../middleware/upload.middleware.js';

const router = Router();

// Enforce authentication on all complaint and incident routes
router.use(authenticate);

// Submit complaint or incident
router.post('/', uploadEvidenceMiddleware, submitComplaintHandler);
router.post('/incident', uploadEvidenceMiddleware, submitIncidentHandler);

// View user complaints
router.get('/my', getMyComplaintsHandler);

// Single complaint and private evidence access
router.get('/:id', getComplaintByIdHandler);
router.get('/:id/evidence/:evidenceId/access', getEvidenceAccessUrlHandler);

export default router;

