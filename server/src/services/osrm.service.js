/**
 * OSRM (Open Source Routing Machine) Driving Directions Service for DriveNPark
 *
 * Computes real road driving routes, distances, durations, GeoJSON geometries,
 * and step-by-turn instructions via OSRM without Google Maps dependencies.
 */

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const REQUEST_TIMEOUT_MS = 10000;

function formatDuration(seconds) {
  const mins = Math.max(1, Math.round(seconds / 60));
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem > 0 ? `${hrs} hr ${rem} min` : `${hrs} hr`;
  }
  return `${mins} min`;
}

function formatStepInstruction(step) {
  const maneuver = step.maneuver || {};
  const type = maneuver.type || 'continue';
  const modifier = maneuver.modifier ? ` ${maneuver.modifier}` : '';
  const roadName = step.name ? ` onto ${step.name}` : '';

  if (type === 'depart') return `Head${modifier}${roadName}`;
  if (type === 'arrive') return 'Arrive at parking destination';
  if (type === 'roundabout' || type === 'rotary') {
    const exit = maneuver.exit ? ` (exit ${maneuver.exit})` : '';
    return `Enter roundabout${exit}${roadName}`;
  }
  if (type === 'turn' || type === 'end of road' || type === 'fork' || type === 'merge') {
    return `Turn${modifier}${roadName}`;
  }
  return `Continue${modifier}${roadName}`;
}

class OsrmService {
  constructor() {
    this.mockAdapter = null;
    this.cache = new Map();
  }

  setMockAdapter(adapter) {
    this.mockAdapter = adapter;
  }

  _getBaseUrl() {
    return (process.env.OSRM_BASE_URL || 'https://router.project-osrm.org').replace(/\/+$/, '');
  }

  _getCached(key) {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    return entry.value;
  }

  _setCache(key, value) {
    if (this.cache.size > 300) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey) this.cache.delete(oldestKey);
    }
    this.cache.set(key, {
      value,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });
  }

  /**
   * Compute driving route between origin and destination using OSRM
   * @param {Object} params
   * @param {number} params.originLat
   * @param {number} params.originLng
   * @param {number} params.destLat
   * @param {number} params.destLng
   * @param {string} [params.travelMode='DRIVE']
   */
  async computeRoute({ originLat, originLng, destLat, destLng, travelMode = 'DRIVE' }) {
    if (this.mockAdapter && typeof this.mockAdapter.computeRoute === 'function') {
      return this.mockAdapter.computeRoute({ originLat, originLng, destLat, destLng, travelMode });
    }

    const cacheKey = `${Number(originLat).toFixed(4)},${Number(originLng).toFixed(4)}->${Number(destLat).toFixed(4)},${Number(destLng).toFixed(4)}`;
    const cached = this._getCached(cacheKey);
    if (cached) return cached;

    // OSRM coordinate order is ALWAYS longitude,latitude
    const profile = 'driving';
    const coords = `${originLng},${originLat};${destLng},${destLat}`;
    const url = `${this._getBaseUrl()}/route/v1/${profile}/${coords}?overview=full&geometries=geojson&steps=true`;

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'User-Agent': process.env.NOMINATIM_USER_AGENT || 'DriveNPark/1.0',
        },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      if (!response.ok) {
        const error = new Error(`OSRM routing service HTTP error: ${response.status}`);
        error.statusCode = 502;
        throw error;
      }

      const data = await response.json();

      if (data.code !== 'Ok' || !Array.isArray(data.routes) || data.routes.length === 0) {
        const error = new Error('No road route could be found between the specified locations.');
        error.statusCode = 404;
        throw error;
      }

      const route = data.routes[0];
      const distanceMeters = Math.round(Number(route.distance || 0));
      const distanceKm = Math.round((distanceMeters / 1000) * 100) / 100;
      const durationSeconds = Math.round(Number(route.duration || 0));

      // Convert GeoJSON [lng, lat] coordinates to Leaflet-ready [lat, lng]
      const rawCoords = route.geometry?.coordinates || [];
      const coordinates = rawCoords.map(([lng, lat]) => [lat, lng]);

      // Extract turn-by-turn steps
      const legs = Array.isArray(route.legs) ? route.legs : [];
      const steps = [];
      for (const leg of legs) {
        for (const step of leg.steps || []) {
          steps.push({
            instruction: formatStepInstruction(step),
            distanceMeters: Math.round(Number(step.distance || 0)),
            durationSeconds: Math.round(Number(step.duration || 0)),
            name: step.name || '',
          });
        }
      }

      const summary =
        legs[0]?.summary && legs[0].summary.trim().length > 0
          ? `via ${legs[0].summary}`
          : 'Recommended driving route';

      const result = {
        roadDistanceMeters: distanceMeters,
        roadDistanceKm: distanceKm,
        durationSeconds,
        durationText: formatDuration(durationSeconds),
        geometry: route.geometry || null,
        coordinates,
        steps,
        description: summary,
        routeSource: 'OSRM',
      };

      this._setCache(cacheKey, result);
      return result;
    } catch (err) {
      if (err.statusCode) throw err;
      const error = new Error(`OSRM routing request failed: ${err.message}`);
      error.statusCode = err.name === 'TimeoutError' ? 504 : 502;
      throw error;
    }
  }
}

export const osrmService = new OsrmService();
export default osrmService;
