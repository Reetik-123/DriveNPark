import { Router } from 'express';
import {
  geocode,
  searchLocations,
  reverseGeocode,
  getNearbyParking,
  getDistance,
  getDirections,
} from '../controllers/location.controller.js';

const router = Router();

// Lightweight per-IP rate limiter for external OSM (Nominatim / OSRM) proxy endpoints
const rateBuckets = new Map();
const RATE_WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 45;

function osmProxyRateLimit(req, res, next) {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const entry = rateBuckets.get(key);

  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return next();
  }

  if (entry.count >= MAX_REQUESTS_PER_WINDOW) {
    return res.status(429).json({
      success: false,
      message: 'Too many location requests. Please wait a moment before trying again.',
    });
  }

  entry.count += 1;
  return next();
}

// Public location services
router.get('/geocode', osmProxyRateLimit, geocode);
router.get('/search', osmProxyRateLimit, searchLocations);
router.get('/reverse', osmProxyRateLimit, reverseGeocode);
router.get('/nearby', getNearbyParking);
router.get('/distance', osmProxyRateLimit, getDistance);
router.get('/directions', osmProxyRateLimit, getDirections);
router.post('/directions', osmProxyRateLimit, getDirections);

export default router;

