import mongoose from 'mongoose';

/**
 * Validates Finder's initial price offer input
 * @param {Object} data
 * @returns {{ isValid: boolean, errors: string[] }}
 */
export const validateOfferInput = (data = {}) => {
  const errors = [];
  const { listingId, proposedHourlyRate, startTime, endTime, spotsRequested = 1, message } = data;

  // 1. listingId validation
  if (!listingId || !mongoose.Types.ObjectId.isValid(listingId)) {
    errors.push('Valid parking listing ID is required');
  }

  // 2. proposedHourlyRate validation
  if (proposedHourlyRate === undefined || proposedHourlyRate === null || proposedHourlyRate === '') {
    errors.push('Proposed hourly rate is required');
  } else {
    const rate = Number(proposedHourlyRate);
    if (isNaN(rate) || !Number.isFinite(rate)) {
      errors.push('Proposed hourly rate must be a valid number');
    } else if (rate <= 0) {
      errors.push('Proposed hourly rate must be greater than zero');
    } else if (rate > 100000) {
      errors.push('Proposed hourly rate cannot exceed ₹100,000');
    }
  }

  // 3. startTime and endTime validation
  if (!startTime) {
    errors.push('Booking start time is required');
  }
  if (!endTime) {
    errors.push('Booking end time is required');
  }

  if (startTime && endTime) {
    const start = new Date(startTime);
    const end = new Date(endTime);
    const now = new Date();

    if (isNaN(start.getTime())) {
      errors.push('Invalid booking start time format');
    } else if (start.getTime() <= now.getTime()) {
      errors.push('Booking start time must be in the future');
    }

    if (isNaN(end.getTime())) {
      errors.push('Invalid booking end time format');
    }

    if (!isNaN(start.getTime()) && !isNaN(end.getTime()) && end.getTime() <= start.getTime()) {
      errors.push('Booking end time must be strictly after start time');
    }
  }

  // 4. spotsRequested validation
  if (spotsRequested !== undefined) {
    const spots = Number(spotsRequested);
    if (!Number.isInteger(spots) || spots < 1) {
      errors.push('Requested spots must be an integer greater than or equal to 1');
    } else if (spots > 50) {
      errors.push('Requested spots cannot exceed 50');
    }
  }

  // 5. message validation
  if (message !== undefined && message !== null) {
    if (typeof message !== 'string') {
      errors.push('Message must be a string');
    } else if (message.length > 1000) {
      errors.push('Message cannot exceed 1000 characters');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Validates Counteroffer input
 * @param {Object} data
 * @returns {{ isValid: boolean, errors: string[] }}
 */
export const validateCounterOfferInput = (data = {}) => {
  const errors = [];
  const { proposedHourlyRate, message } = data;

  if (proposedHourlyRate === undefined || proposedHourlyRate === null || proposedHourlyRate === '') {
    errors.push('Counteroffer hourly rate is required');
  } else {
    const rate = Number(proposedHourlyRate);
    if (isNaN(rate) || !Number.isFinite(rate)) {
      errors.push('Counteroffer hourly rate must be a valid number');
    } else if (rate <= 0) {
      errors.push('Counteroffer hourly rate must be greater than zero');
    } else if (rate > 100000) {
      errors.push('Counteroffer hourly rate cannot exceed ₹100,000');
    }
  }

  if (message !== undefined && message !== null) {
    if (typeof message !== 'string') {
      errors.push('Message must be a string');
    } else if (message.length > 1000) {
      errors.push('Message cannot exceed 1000 characters');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Validates Rejection reason input
 * @param {Object} data
 * @returns {{ isValid: boolean, errors: string[] }}
 */
export const validateRejectInput = (data = {}) => {
  const errors = [];
  const { reason, message } = data;
  const note = reason !== undefined ? reason : message;

  if (note === undefined || note === null || (typeof note === 'string' && !note.trim())) {
    errors.push('Rejection reason is required');
  } else if (typeof note !== 'string') {
    errors.push('Rejection reason must be a string');
  } else if (note.trim().length > 1000) {
    errors.push('Rejection reason cannot exceed 1000 characters');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};
