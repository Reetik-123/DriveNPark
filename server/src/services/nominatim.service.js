/**
 * Nominatim Geocoding & Reverse Geocoding Service for DriveNPark
 *
 * Uses OpenStreetMap's Nominatim API with:
 * - Strict 1-request-per-second rate queue (respecting Nominatim usage policy)
 * - In-memory TTL caching to avoid redundant lookups
 * - Custom User-Agent identification
 * - Request timeouts and normalized error handling
 * - Pluggable mock adapter for deterministic automated testing
 */

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const REQUEST_TIMEOUT_MS = 8000;
const MIN_INTERVAL_MS = 1050; // > 1 second between live Nominatim requests

function normalizeAddressComponents(addr = {}) {
  return {
    building: addr.house_number || addr.building || addr.house_name || '',
    street: addr.road || addr.pedestrian || addr.footway || addr.path || '',
    area: addr.suburb || addr.neighbourhood || addr.quarter || addr.city_district || addr.residential || '',
    city: addr.city || addr.town || addr.village || addr.municipality || addr.state_district || '',
    state: addr.state || '',
    postalCode: addr.postcode || '',
    country: addr.country || 'India',
  };
}

class NominatimService {
  constructor() {
    this.mockAdapter = null;
    this.cache = new Map();
    this.lastRequestAt = 0;
    this.queue = Promise.resolve();
  }

  setMockAdapter(adapter) {
    this.mockAdapter = adapter;
  }

  isConfigured() {
    return true;
  }

  _getBaseUrl() {
    return (process.env.NOMINATIM_BASE_URL || 'https://nominatim.openstreetmap.org').replace(/\/+$/, '');
  }

  _getUserAgent() {
    return (
      process.env.NOMINATIM_USER_AGENT ||
      'DriveNPark/1.0 (Smart Parking Marketplace; support@drivenpark.local)'
    );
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
    if (this.cache.size > 500) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey) this.cache.delete(oldestKey);
    }
    this.cache.set(key, {
      value,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });
  }

  /**
   * Queue requests so live Nominatim never receives > 1 req/sec
   */
  _enqueue(fn) {
    const run = this.queue.then(async () => {
      const elapsed = Date.now() - this.lastRequestAt;
      if (elapsed < MIN_INTERVAL_MS) {
        await new Promise((resolve) => setTimeout(resolve, MIN_INTERVAL_MS - elapsed));
      }
      this.lastRequestAt = Date.now();
      return fn();
    });
    // Keep queue alive even if one request rejects
    this.queue = run.catch(() => {});
    return run;
  }

  async _fetchJson(url) {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': this._getUserAgent(),
        Accept: 'application/json',
        'Accept-Language': 'en',
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (response.status === 429) {
      const error = new Error('Geocoding service is busy. Please wait a moment and try again.');
      error.statusCode = 429;
      throw error;
    }

    if (!response.ok) {
      const error = new Error(`Nominatim API HTTP error: ${response.status}`);
      error.statusCode = 502;
      throw error;
    }

    return response.json();
  }

  /**
   * Search address suggestions via Nominatim
   * @param {string} query
   * @param {number} [limit=5]
   */
  async searchAddresses(query, limit = 5) {
    if (!query || typeof query !== 'string' || query.trim().length < 3) {
      const error = new Error('Please provide a valid address of at least 3 characters.');
      error.statusCode = 400;
      throw error;
    }

    const trimmed = query.trim();
    const safeLimit = Math.min(8, Math.max(1, parseInt(limit, 10) || 5));

    if (this.mockAdapter && typeof this.mockAdapter.searchAddresses === 'function') {
      return this.mockAdapter.searchAddresses(trimmed, safeLimit);
    }
    if (this.mockAdapter && typeof this.mockAdapter.geocodeAddress === 'function') {
      const single = await this.mockAdapter.geocodeAddress(trimmed);
      return [single];
    }

    const cacheKey = `search:${trimmed.toLowerCase()}:${safeLimit}`;
    const cached = this._getCached(cacheKey);
    if (cached) return cached;

    const params = new URLSearchParams({
      q: trimmed,
      format: 'jsonv2',
      addressdetails: '1',
      limit: String(safeLimit),
    });
    const url = `${this._getBaseUrl()}/search?${params.toString()}`;

    try {
      const results = await this._enqueue(() => this._fetchJson(url));
      if (!Array.isArray(results) || results.length === 0) {
        return [];
      }

      const normalized = results.map((item) => ({
        formattedAddress: item.display_name,
        location: {
          lat: parseFloat(item.lat),
          lng: parseFloat(item.lon),
        },
        placeId: item.place_id ? String(item.place_id) : null,
        osmType: item.osm_type || null,
        osmId: item.osm_id || null,
        addressComponents: normalizeAddressComponents(item.address),
      }));

      this._setCache(cacheKey, normalized);
      return normalized;
    } catch (err) {
      if (err.statusCode) throw err;
      const error = new Error(`Unable to reach Nominatim geocoding service: ${err.message}`);
      error.statusCode = err.name === 'TimeoutError' ? 504 : 502;
      throw error;
    }
  }

  /**
   * Forward geocode a single address
   * @param {string} address
   */
  async geocodeAddress(address) {
    if (!address || typeof address !== 'string' || address.trim().length < 3) {
      const error = new Error('Please provide a valid address of at least 3 characters.');
      error.statusCode = 400;
      throw error;
    }

    const trimmed = address.trim();

    if (this.mockAdapter && typeof this.mockAdapter.geocodeAddress === 'function') {
      return this.mockAdapter.geocodeAddress(trimmed);
    }

    const results = await this.searchAddresses(trimmed, 1);
    if (!results || results.length === 0) {
      const error = new Error(`No geographic location found for address: "${trimmed}"`);
      error.statusCode = 404;
      throw error;
    }

    return results[0];
  }

  /**
   * Reverse geocode coordinates into a structured address
   * @param {number} lat
   * @param {number} lng
   */
  async reverseGeocode(lat, lng) {
    const parsedLat = Number(lat);
    const parsedLng = Number(lng);

    if (
      Number.isNaN(parsedLat) ||
      Number.isNaN(parsedLng) ||
      parsedLat < -90 ||
      parsedLat > 90 ||
      parsedLng < -180 ||
      parsedLng > 180
    ) {
      const error = new Error('Valid latitude and longitude are required for reverse geocoding.');
      error.statusCode = 400;
      throw error;
    }

    if (this.mockAdapter && typeof this.mockAdapter.reverseGeocode === 'function') {
      return this.mockAdapter.reverseGeocode(parsedLat, parsedLng);
    }

    const cacheKey = `rev:${parsedLat.toFixed(5)},${parsedLng.toFixed(5)}`;
    const cached = this._getCached(cacheKey);
    if (cached) return cached;

    const params = new URLSearchParams({
      lat: String(parsedLat),
      lon: String(parsedLng),
      format: 'jsonv2',
      addressdetails: '1',
      zoom: '18',
    });
    const url = `${this._getBaseUrl()}/reverse?${params.toString()}`;

    try {
      const data = await this._enqueue(() => this._fetchJson(url));
      if (!data || data.error || !data.display_name) {
        const error = new Error('No address found for the selected map coordinates.');
        error.statusCode = 404;
        throw error;
      }

      const normalized = {
        formattedAddress: data.display_name,
        location: {
          lat: parsedLat,
          lng: parsedLng,
        },
        placeId: data.place_id ? String(data.place_id) : null,
        addressComponents: normalizeAddressComponents(data.address),
      };

      this._setCache(cacheKey, normalized);
      return normalized;
    } catch (err) {
      if (err.statusCode) throw err;
      const error = new Error(`Unable to reach Nominatim reverse geocoding service: ${err.message}`);
      error.statusCode = err.name === 'TimeoutError' ? 504 : 502;
      throw error;
    }
  }
}

export const nominatimService = new NominatimService();
export default nominatimService;
