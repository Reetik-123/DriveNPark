/**
 * Google Maps Platform Service for DriveNPark
 *
 * Encapsulates Geocoding, Distance Calculations, and Routes API calls.
 * Provides Haversine straight-line calculation and Google Routes API road routing.
 * Features a pluggable mock adapter for deterministic automated testing.
 */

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

class GoogleMapsService {
  constructor() {
    this.mockAdapter = null;
  }

  /**
   * Set a mock adapter for automated testing or simulation
   * @param {Object|null} adapter
   */
  setMockAdapter(adapter) {
    this.mockAdapter = adapter;
  }

  /**
   * Check whether Google Maps server API key is configured
   * @returns {boolean}
   */
  isConfigured() {
    if (this.mockAdapter) return true;
    const key = process.env.GOOGLE_MAPS_API_KEY;
    return Boolean(
      key &&
      typeof key === 'string' &&
      key.trim().length > 0 &&
      !key.includes('your_google_maps')
    );
  }

  /**
   * Internal helper to retrieve the API key or throw 503 if unconfigured
   * @returns {string}
   */
  _getApiKey() {
    if (!this.isConfigured()) {
      const error = new Error(
        'Google Maps service is not configured. Please configure GOOGLE_MAPS_API_KEY in the environment.'
      );
      error.statusCode = 503;
      throw error;
    }
    return process.env.GOOGLE_MAPS_API_KEY.trim();
  }

  /**
   * Geocode a human-readable address into geographic coordinates
   * @param {string} address
   * @returns {Promise<{ formattedAddress: string, location: { lat: number, lng: number }, placeId: string }>}
   */
  async geocodeAddress(address) {
    if (!address || typeof address !== 'string' || address.trim().length < 3) {
      const error = new Error('Please provide a valid address of at least 3 characters.');
      error.statusCode = 400;
      throw error;
    }

    const trimmedAddress = address.trim();

    if (this.mockAdapter && typeof this.mockAdapter.geocodeAddress === 'function') {
      return this.mockAdapter.geocodeAddress(trimmedAddress);
    }

    const apiKey = this._getApiKey();
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
      trimmedAddress
    )}&key=${apiKey}`;

    try {
      const response = await fetch(url);
      if (!response.ok) {
        const error = new Error(`Google Geocoding API HTTP error: ${response.status}`);
        error.statusCode = 502;
        throw error;
      }

      const data = await response.json();

      if (data.status === 'ZERO_RESULTS') {
        const error = new Error(`No geographic location found for address: "${trimmedAddress}"`);
        error.statusCode = 404;
        throw error;
      }

      if (data.status !== 'OK' || !data.results || data.results.length === 0) {
        const message = data.error_message || `Geocoding failed with status: ${data.status}`;
        const error = new Error(message);
        error.statusCode = data.status === 'REQUEST_DENIED' ? 503 : 502;
        throw error;
      }

      const topResult = data.results[0];
      return {
        formattedAddress: topResult.formatted_address,
        location: {
          lat: topResult.geometry.location.lat,
          lng: topResult.geometry.location.lng,
        },
        placeId: topResult.place_id || null,
      };
    } catch (err) {
      if (err.statusCode) throw err;
      const error = new Error(`Unable to reach Google Geocoding service: ${err.message}`);
      error.statusCode = 502;
      throw error;
    }
  }

  /**
   * Compute driving directions and road distance between two points using Google Routes API v2
   * @param {Object} params
   * @param {number} params.originLat
   * @param {number} params.originLng
   * @param {number} params.destLat
   * @param {number} params.destLng
   * @param {string} [params.travelMode='DRIVE']
   * @returns {Promise<{
   *   roadDistanceMeters: number,
   *   roadDistanceKm: number,
   *   durationSeconds: number,
   *   durationText: string,
   *   encodedPolyline: string,
   *   description: string,
   *   routeSource: string
   * }>}
   */
  async computeRoute({ originLat, originLng, destLat, destLng, travelMode = 'DRIVE' }) {
    if (this.mockAdapter && typeof this.mockAdapter.computeRoute === 'function') {
      return this.mockAdapter.computeRoute({ originLat, originLng, destLat, destLng, travelMode });
    }

    const apiKey = this._getApiKey();
    const url = 'https://routes.googleapis.com/directions/v2:computeRoutes';

    const requestBody = {
      origin: {
        location: {
          latLng: {
            latitude: originLat,
            longitude: originLng,
          },
        },
      },
      destination: {
        location: {
          latLng: {
            latitude: destLat,
            longitude: destLng,
          },
        },
      },
      travelMode: travelMode === 'TWO_WHEELER' ? 'TWO_WHEELER' : 'DRIVE',
      routingPreference: 'TRAFFIC_AWARE',
    };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask':
            'routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline,routes.description',
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorText = await response.text();
        const error = new Error(`Google Routes API returned error ${response.status}: ${errorText}`);
        error.statusCode = 502;
        throw error;
      }

      const data = await response.json();

      if (!data.routes || data.routes.length === 0) {
        const error = new Error('No road route could be found between the specified locations.');
        error.statusCode = 404;
        throw error;
      }

      const route = data.routes[0];
      const distanceMeters = Number(route.distanceMeters || 0);
      const distanceKm = Math.round((distanceMeters / 1000) * 100) / 100;

      // Duration string in format e.g. "1245s"
      let durationSeconds = 0;
      if (typeof route.duration === 'string') {
        durationSeconds = parseInt(route.duration.replace('s', ''), 10) || 0;
      }

      const minutes = Math.round(durationSeconds / 60);
      const durationText =
        minutes >= 60
          ? `${Math.floor(minutes / 60)} hr ${minutes % 60} min`
          : `${minutes} min`;

      return {
        roadDistanceMeters: distanceMeters,
        roadDistanceKm: distanceKm,
        durationSeconds,
        durationText,
        encodedPolyline: route.polyline?.encodedPolyline || '',
        description: route.description || 'Fastest route',
        routeSource: 'GOOGLE_ROUTES_API',
      };
    } catch (err) {
      if (err.statusCode) throw err;
      const error = new Error(`Google Routes API request failed: ${err.message}`);
      error.statusCode = 502;
      throw error;
    }
  }
}

export const googleMapsService = new GoogleMapsService();
export default googleMapsService;

