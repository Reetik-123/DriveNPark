import { Router } from 'express';
import {
  getPendingListings,
  getAllListings,
  approveListing,
  rejectListing,
  suspendListing,
  verifyProviderProfile,
  getAdminProviderProfiles,
} from '../controllers/admin.controller.js';
import {
  getAllPayments,
  getAdminPaymentById,
  refundPayment,
  getRefundHistory,
} from '../controllers/admin.payment.controller.js';
import {
  getAdminComplaints,
  getAdminComplaintById,
  addInvestigationNoteHandler,
  updateComplaintStatusHandler,
  resolveComplaintHandler,
  rejectComplaintHandler,
  suspendUserHandler,
  reinstateUserHandler,
  reinstateListingHandler,
  getAdminAppealsHandler,
  decideAppealHandler,
  getModerationAuditLogsHandler,
} from '../controllers/admin.safety.controller.js';
import {
  analyzeDocumentAI,
  summarizeComplaintAI,
} from '../controllers/gemini.controller.js';
import {
  getPendingDocuments,
  getAllDocuments,
  getAdminDocumentById,
  getAdminDocumentAccessUrl,
  approveDocument,
  rejectDocument,
  getDocumentReviewHistory,
} from '../controllers/admin.document.controller.js';
import { authenticate, authorizeRoles } from '../middleware/auth.middleware.js';

const router = Router();

// Enforce ADMIN authentication and authorization on all admin routes
router.use(authenticate, authorizeRoles('ADMIN'));

// Listing Moderation Routes
router.get('/listings/pending', getPendingListings);
router.get('/listings', getAllListings);
router.patch('/listings/:id/approve', approveListing);
router.patch('/listings/:id/reject', rejectListing);
router.patch('/listings/:id/suspend', suspendListing);
router.patch('/listings/:id/reinstate', reinstateListingHandler);

// User Moderation Routes
router.patch('/users/:id/suspend', suspendUserHandler);
router.patch('/users/:id/reinstate', reinstateUserHandler);

// Provider Verification Routes
router.get('/providers', getAdminProviderProfiles);
router.patch('/providers/:id/verification', verifyProviderProfile);

// Admin Document Review Routes
router.get('/documents/pending', getPendingDocuments);
router.get('/documents', getAllDocuments);
router.get('/documents/:id', getAdminDocumentById);
router.get('/documents/:id/access', getAdminDocumentAccessUrl);
router.get('/documents/:id/history', getDocumentReviewHistory);
router.post('/documents/:id/ai-analysis', analyzeDocumentAI);
router.patch('/documents/:id/approve', approveDocument);
router.patch('/documents/:id/reject', rejectDocument);

// Admin Complaints & Dispute Management Routes
router.get('/complaints', getAdminComplaints);
router.get('/complaints/:id', getAdminComplaintById);
router.post('/complaints/:id/notes', addInvestigationNoteHandler);
router.post('/complaints/:id/ai-summary', summarizeComplaintAI);
router.patch('/complaints/:id/status', updateComplaintStatusHandler);
router.patch('/complaints/:id/resolve', resolveComplaintHandler);
router.patch('/complaints/:id/reject', rejectComplaintHandler);

// Admin Appeals Review Routes
router.get('/appeals', getAdminAppealsHandler);
router.patch('/appeals/:id/decide', decideAppealHandler);

// Moderation Audit Log Route
router.get('/moderation/audit-logs', getModerationAuditLogsHandler);

// Admin Payment & Refund Management Routes
router.get('/payments', getAllPayments);
router.get('/payments/refunds', getRefundHistory);
router.get('/payments/:id', getAdminPaymentById);
router.post('/payments/:id/refund', refundPayment);

export default router;

