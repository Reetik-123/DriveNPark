/**
 * Text & Currency Display Helpers
 * Formats user-entered titles/labels for clean editorial display
 * without mutating database values or altering emails/IDs/URLs.
 */

export const formatDisplayTitle = (str) => {
  if (!str || typeof str !== 'string') return '';
  return str
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((word) => {
      if (!word) return '';
      // Preserve uppercase acronyms (e.g., EV, SUV, VIP, AC)
      if (word.length <= 3 && word === word.toUpperCase() && /^[A-Z0-9]+$/.test(word)) {
        return word;
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
};

export const formatINR = (val) => {
  const num = typeof val === 'number' ? val : Number(val);
  if (Number.isNaN(num) || val === null || val === undefined) {
    return '₹0';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
};

export const formatListingLocation = (listing) => {
  if (!listing) return 'Location unavailable';
  const address = listing.address || listing.location?.address;
  const city = listing.city || listing.location?.city;
  const state = listing.state || listing.location?.state;
  const parts = [address, city, state].filter((p) => typeof p === 'string' && p.trim().length > 0);
  if (parts.length > 0) {
    return Array.from(new Set(parts.map((p) => p.trim()))).join(', ');
  }
  return 'Location unavailable';
};

export default {
  formatDisplayTitle,
  formatINR,
  formatListingLocation,
};
