/**
 * DriveNPark Image Helper Utilities
 *
 * Robust resolution and fallback handling for user-uploaded Cloudinary photos.
 * Ensures valid HTTPS image URLs are always extracted regardless of whether
 * records store `secureUrl`, `url`, or raw string paths.
 * Prevents `[object Object]` or `undefined` from reaching <img> elements.
 */

export const DEFAULT_PARKING_IMAGE =
  'https://images.unsplash.com/photo-1506521781263-d8422e82f27a?auto=format&fit=crop&w=800&q=80';

export const DEFAULT_GALLERY_FALLBACKS = [
  'https://images.unsplash.com/photo-1506521781263-d8422e82f27a?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1590674899484-d5640e854abe?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1543465077-db45d34b88a5?auto=format&fit=crop&w=600&q=80',
];

/**
 * Resolves a safe image URL string from any photo representation
 * @param {Object|string|null} photo
 * @param {string|null} fallback
 * @returns {string|null}
 */
export const resolvePhotoUrl = (photo, fallback = DEFAULT_PARKING_IMAGE) => {
  if (!photo) return fallback;

  if (typeof photo === 'string') {
    const trimmed = photo.trim();
    if (trimmed.length > 0 && trimmed !== '[object Object]') {
      return trimmed;
    }
    return fallback;
  }

  if (typeof photo === 'object') {
    const candidate = photo.secureUrl || photo.url;
    if (typeof candidate === 'string') {
      const trimmed = candidate.trim();
      if (trimmed.length > 0 && trimmed !== '[object Object]') {
        return trimmed;
      }
    }
  }

  return fallback;
};

/**
 * Returns the primary or first available cover photo URL for a listing
 * @param {Object|null} listing
 * @param {string} fallback
 * @returns {string}
 */
export const getListingCoverPhoto = (listing, fallback = DEFAULT_PARKING_IMAGE) => {
  if (!listing) return fallback;

  // If photos array exists
  if (Array.isArray(listing.photos) && listing.photos.length > 0) {
    const primary = listing.photos.find((p) => p && typeof p === 'object' && p.isPrimary);
    const target = primary || listing.photos[0];
    return resolvePhotoUrl(target, fallback);
  }

  // If a direct photo/cover property exists on listing object
  if (listing.photo || listing.coverImage || listing.image) {
    return resolvePhotoUrl(listing.photo || listing.coverImage || listing.image, fallback);
  }

  return fallback;
};

/**
 * Returns an array of valid photo URLs for a parking listing
 * @param {Object|null} listing
 * @param {Array<string>} fallbackArray
 * @returns {Array<string>}
 */
export const getListingPhotos = (listing, fallbackArray = DEFAULT_GALLERY_FALLBACKS) => {
  if (!listing || !Array.isArray(listing.photos) || listing.photos.length === 0) {
    return fallbackArray;
  }

  const resolved = listing.photos
    .map((p) => resolvePhotoUrl(p, null))
    .filter((url) => typeof url === 'string' && url.length > 0 && url !== '[object Object]');

  return resolved.length > 0 ? resolved : fallbackArray;
};

/**
 * Safe onError handler for <img> elements that prevents infinite loops
 * @param {Event} event
 * @param {string} fallback
 */
export const handleImageError = (event, fallback = DEFAULT_PARKING_IMAGE) => {
  if (event?.currentTarget) {
    event.currentTarget.onerror = null; // Prevent infinite fallback loop
    event.currentTarget.src = fallback;
  }
};

