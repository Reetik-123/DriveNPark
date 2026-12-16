/**
 * Unified OpenStreetMap Location Service Facade for DriveNPark
 *
 * Combines Haversine distance calculations, Nominatim geocoding/reverse geocoding,
 * and OSRM driving route computation.
 */

import nominatimService from './nominatim.service.js';
import osrmService from './osrm.service.js';

/**
 * Calculate Great-Circle (Straight-Line) distance using the Haversine formula
 * @param {number} lat1 - Latitude of point 1 in degrees
 * @param {number} lon1 - Longitude of point 1 in degrees
 * @param {number} lat2 - Latitude of point 2 in degrees
 * @param {number} lon2 - Longitude of point 2 in degrees
 * @returns {{ distanceMeters: number, distanceKm: number }}
 */
export function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000; // Earth radius in meters
  const toRad = (deg) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  const distanceMeters = Math.round(R * c);
  const distanceKm = Math.round((distanceMeters / 1000) * 100) / 100;

  return { distanceMeters, distanceKm };
}

class OsmLocationService {
  setMockAdapter(adapter) {
    nominatimService.setMockAdapter(adapter);
    osrmService.setMockAdapter(adapter);
  }

  isConfigured() {
    return nominatimService.isConfigured();
  }

  searchAddresses(query, limit = 5) {
    return nominatimService.searchAddresses(query, limit);
  }

  geocodeAddress(address) {
    return nominatimService.geocodeAddress(address);
  }

  reverseGeocode(lat, lng) {
    return nominatimService.reverseGeocode(lat, lng);
  }

  computeRoute(params) {
    return osrmService.computeRoute(params);
  }
}

export const osmLocationService = new OsmLocationService();
export default osmLocationService;
