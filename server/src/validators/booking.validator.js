import mongoose from 'mongoose';

/**
 * Validation helpers for Booking endpoints
 */

export const validateBookingRequestInput = (data = {}) => {
  const errors = [];
  const { listingId, startTime, endTime, spotsRequested } = data;

  // Listing ID validation
  if (!listingId || !mongoose.Types.ObjectId.isValid(listingId)) {
    errors.push('A valid parking listing ID is required');
  }

  // Start & End Time validation
  let start, end;
  if (!startTime) {
    errors.push('Booking start time is required');
  } else {
    start = new Date(startTime);
    if (isNaN(start.getTime())) {
      errors.push('Start time must be a valid ISO date');
    }
  }

  if (!endTime) {
    errors.push('Booking end time is required');
  } else {
    end = new Date(endTime);
    if (isNaN(end.getTime())) {
      errors.push('End time must be a valid ISO date');
    }
  }

  if (start && end && !isNaN(start.getTime()) && !isNaN(end.getTime())) {
    // Clock skew allowance: 60 seconds
    const nowWithTolerance = new Date(Date.now() - 60000);
    if (start < nowWithTolerance) {
      errors.push('Booking start time cannot be in the past');
    }
    if (start >= end) {
      errors.push('Booking end time must be strictly after start time');
    }
  }

  // Spots Requested validation
  if (
    spotsRequested === undefined ||
    typeof spotsRequested !== 'number' ||
    !Number.isInteger(spotsRequested) ||
    spotsRequested < 1
  ) {
    errors.push('Spots requested must be an integer greater than or equal to 1');
  }

  // Optional negotiationId validation
  if (data.negotiationId !== undefined && data.negotiationId !== null && data.negotiationId !== '') {
    if (!mongoose.Types.ObjectId.isValid(data.negotiationId)) {
      errors.push('negotiationId must be a valid ObjectId');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const validateAvailabilityQuery = (query = {}) => {
  const errors = [];
  const { startTime, endTime } = query;

  if (!startTime) {
    errors.push('Query parameter startTime is required');
  }
  if (!endTime) {
    errors.push('Query parameter endTime is required');
  }

  if (startTime && endTime) {
    const start = new Date(startTime);
    const end = new Date(endTime);

    if (isNaN(start.getTime())) {
      errors.push('startTime must be a valid ISO date format');
    }
    if (isNaN(end.getTime())) {
      errors.push('endTime must be a valid ISO date format');
    }

    if (!isNaN(start.getTime()) && !isNaN(end.getTime()) && start >= end) {
      errors.push('endTime must be strictly after startTime');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export default {
  validateBookingRequestInput,
  validateAvailabilityQuery,
};

