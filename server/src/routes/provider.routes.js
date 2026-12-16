import { Router } from 'express';
import {
  createProfile,
  getProfile,
  updateProfile,
  createListing,
  getMyListings,
  getMyListingById,
  updateMyListing,
  deleteMyListing,
  submitListingForReview,
} from '../controllers/provider.controller.js';
import { suggestPriceAI } from '../controllers/gemini.controller.js';
import {
  getProviderBookings,
  getProviderBookingById,
  acceptBooking,
  rejectBooking,
  completeProviderBooking,
} from '../controllers/provider.booking.controller.js';
import {
  getIncomingNegotiations,
  acceptOfferHandler,
  rejectOfferHandler,
  counterOfferHandler,
} from '../controllers/negotiation.controller.js';
import {
  uploadListingPhotos,
  deleteListingPhoto,
  setPrimaryListingPhoto,
  replaceListingPhoto,
  uploadVerificationDocument,
  getMyDocuments,
  getMyDocumentAccessUrl,
  replaceVerificationDocument,
} from '../controllers/provider.media.controller.js';
import {
  uploadListingPhotosMiddleware,
  uploadProviderDocumentMiddleware,
} from '../middleware/upload.middleware.js';
import { authenticate, authorizeRoles } from '../middleware/auth.middleware.js';

const router = Router();

// Enforce PROVIDER authentication and authorization on all provider routes
router.use(authenticate, authorizeRoles('PROVIDER'));

// Provider Profile Routes
router.post('/profile', createProfile);
router.get('/profile', getProfile);
router.put('/profile', updateProfile);

// Parking Listing Routes
router.post('/listings', createListing);
router.post('/listings/ai-price-suggestion', suggestPriceAI);
router.get('/listings', getMyListings);
router.get('/listings/:id', getMyListingById);
router.put('/listings/:id', updateMyListing);
router.delete('/listings/:id', deleteMyListing);
router.post('/listings/:id/submit', submitListingForReview);

// Parking Listing Photo Management Routes
router.post('/listings/:id/photos', uploadListingPhotosMiddleware, uploadListingPhotos);
router.delete('/listings/:id/photos/:photoId', deleteListingPhoto);
router.patch('/listings/:id/photos/:photoId/primary', setPrimaryListingPhoto);
router.put('/listings/:id/photos/:photoId', uploadListingPhotosMiddleware, replaceListingPhoto);

// Provider Verification Document Routes
router.post('/documents', uploadProviderDocumentMiddleware, uploadVerificationDocument);
router.get('/documents', getMyDocuments);
router.get('/documents/:id/access', getMyDocumentAccessUrl);
router.put('/documents/:id/replace', uploadProviderDocumentMiddleware, replaceVerificationDocument);

// Provider Booking Management Routes
router.get('/bookings', getProviderBookings);
router.get('/bookings/:id', getProviderBookingById);
router.patch('/bookings/:id/accept', acceptBooking);
router.patch('/bookings/:id/reject', rejectBooking);
router.patch('/bookings/:id/complete', completeProviderBooking);

// Provider Price Negotiation Management Routes
router.get('/negotiations', getIncomingNegotiations);
router.patch('/negotiations/:id/accept', acceptOfferHandler);
router.patch('/negotiations/:id/reject', rejectOfferHandler);
router.patch('/negotiations/:id/counter', counterOfferHandler);

export default router;

