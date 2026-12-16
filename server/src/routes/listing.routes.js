import { Router } from 'express';
import {
  getPublicListings,
  getPublicListingById,
  getListingAvailability,
} from '../controllers/listing.controller.js';
import { getNearbyParking } from '../controllers/location.controller.js';

const router = Router();

// Public Finder routes - only approved listings from verified providers are returned
router.get('/', getPublicListings);
router.get('/nearby', getNearbyParking);
router.get('/:id/availability', getListingAvailability);
router.get('/:id', getPublicListingById);

export default router;

