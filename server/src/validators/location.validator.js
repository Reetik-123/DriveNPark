/**
 * Location Validation Utility for DriveNPark
 */

/**
 * Validate coordinates (latitude and longitude)
 * @param {number|string} lat
 * @param {number|string} lng
 * @returns {{ valid: boolean, errors: string[], latitude?: number, longitude?: number }}
 */
export function validateCoordinates(lat, lng) {
  const errors = [];

  if (lat === undefined || lat === null || lat === '') {
    errors.push('Latitude is required');
  }
  if (lng === undefined || lng === null || lng === '') {
    errors.push('Longitude is required');
  }

  const parsedLat = parseFloat(lat);
  const parsedLng = parseFloat(lng);

  if (isNaN(parsedLat)) {
    errors.push('Latitude must be a valid number');
  } else if (parsedLat < -90 || parsedLat > 90) {
    errors.push('Latitude must be between -90 and 90 degrees');
  }

  if (isNaN(parsedLng)) {
    errors.push('Longitude must be a valid number');
  } else if (parsedLng < -180 || parsedLng > 180) {
    errors.push('Longitude must be between -180 and 180 degrees');
  }

  return {
    valid: errors.length === 0,
    errors,
    latitude: parsedLat,
    longitude: parsedLng,
  };
}

/**
 * Validate search radius
 * @param {number|string} radius
 * @param {number} [maxRadius=50000]
 * @returns {{ valid: boolean, errors: string[], radiusMeters: number }}
 */
export function validateRadius(radius, maxRadius = 50000) {
  const errors = [];
  const defaultRadius = 5000;

  if (radius === undefined || radius === null || radius === '') {
    return { valid: true, errors: [], radiusMeters: defaultRadius };
  }

  const parsedRadius = parseFloat(radius);

  if (isNaN(parsedRadius) || parsedRadius <= 0) {
    errors.push('Search radius must be a positive number of meters');
  } else if (parsedRadius > maxRadius) {
    errors.push(`Search radius cannot exceed ${maxRadius} meters (${maxRadius / 1000} km)`);
  }

  return {
    valid: errors.length === 0,
    errors,
    radiusMeters: errors.length === 0 ? parsedRadius : defaultRadius,
  };
}

/**
 * Validate geocode address query
 * @param {string} address
 * @returns {{ valid: boolean, errors: string[], address?: string }}
 */
export function validateAddress(address) {
  const errors = [];

  if (!address || typeof address !== 'string' || address.trim().length === 0) {
    errors.push('Address query parameter is required');
  } else {
    const trimmed = address.trim();
    if (trimmed.length < 3) {
      errors.push('Address must be at least 3 characters long');
    }
    if (trimmed.length > 255) {
      errors.push('Address cannot exceed 255 characters');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    address: address ? address.trim() : '',
  };
}

