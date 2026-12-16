import { Router } from 'express';
import {
  geocode,
  getNearbyParking,
  getDistance,
  getDirections,
} from '../controllers/location.controller.js';

const router = Router();

// Public location services
router.get('/geocode', geocode);
router.get('/nearby', getNearbyParking);
router.get('/distance', getDistance);
router.get('/directions', getDirections);
router.post('/directions', getDirections);

export default router;

