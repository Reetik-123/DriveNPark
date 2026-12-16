import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import ParkingListing from '../models/ParkingListing.js';

/**
 * Booking Availability & Concurrency Service
 *
 * Implements strict interval overlap detection, multi-spot peak capacity calculation,
 * and transactional serialization to prevent concurrent double bookings.
 */

/**
 * Calculates peak occupied spot count for a listing during a time range [startTime, endTime].
 * Two intervals overlap when: existing.startTime < requested.endTime AND existing.endTime > requested.startTime.
 * Adjacent intervals (e.g. 10:00-12:00 and 12:00-14:00) do NOT overlap.
 *
 * @param {string|ObjectId} listingId
 * @param {Date} startTime
 * @param {Date} endTime
 * @param {ClientSession|null} session
 * @returns {Promise<{ peakOccupiedSpots: number, overlappingBookings: Array }>}
 */
export const calculateOccupiedSpots = async (listingId, startTime, endTime, session = null) => {
  const query = {
    listing: listingId,
    status: 'CONFIRMED',
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
  };

  const bookingQuery = Booking.find(query);
  if (session) {
    bookingQuery.session(session);
  }

  const overlappingBookings = await bookingQuery;

  if (overlappingBookings.length === 0) {
    return { peakOccupiedSpots: 0, overlappingBookings: [] };
  }

  // Determine discrete sampling points across the requested interval
  // The occupancy level S(t) changes exclusively at the startTime of any overlapping booking
  const timePoints = new Set();
  timePoints.add(startTime.getTime());

  for (const b of overlappingBookings) {
    const bStart = b.startTime.getTime();
    if (bStart >= startTime.getTime() && bStart < endTime.getTime()) {
      timePoints.add(bStart);
    }
  }

  let peakOccupiedSpots = 0;

  for (const t of timePoints) {
    let currentOccupied = 0;
    for (const b of overlappingBookings) {
      if (b.startTime.getTime() <= t && b.endTime.getTime() > t) {
        currentOccupied += b.spotsRequested;
      }
    }
    if (currentOccupied > peakOccupiedSpots) {
      peakOccupiedSpots = currentOccupied;
    }
  }

  return { peakOccupiedSpots, overlappingBookings };
};

/**
 * Check if the requested number of spots is available during the interval.
 *
 * @param {string|ObjectId} listingId
 * @param {Date} startTime
 * @param {Date} endTime
 * @param {number} spotsRequested
 * @param {ClientSession|null} session
 * @returns {Promise<{ totalSpots: number, bookedSpots: number, availableSpots: number, isAvailable: boolean }>}
 */
export const checkAvailability = async (
  listingId,
  startTime,
  endTime,
  spotsRequested = 1,
  session = null
) => {
  const listingQuery = ParkingListing.findById(listingId);
  if (session) {
    listingQuery.session(session);
  }
  const listing = await listingQuery;

  if (!listing) {
    const err = new Error('Parking listing not found');
    err.statusCode = 404;
    throw err;
  }

  const totalSpots = listing.totalSpots;
  const { peakOccupiedSpots } = await calculateOccupiedSpots(
    listingId,
    startTime,
    endTime,
    session
  );

  const availableSpots = Math.max(0, totalSpots - peakOccupiedSpots);
  const isAvailable = availableSpots >= spotsRequested;

  return {
    totalSpots,
    bookedSpots: peakOccupiedSpots,
    availableSpots,
    isAvailable,
  };
};

/**
 * Calculates pricing for a booking duration and spot count
 *
 * @param {Object} listing
 * @param {Date} startTime
 * @param {Date} endTime
 * @param {number} spotsRequested
 * @returns {{ hours: number, hourlyRateAtBooking: number, totalPrice: number, currency: string }}
 */
export const calculateBookingPrice = (
  listing,
  startTime,
  endTime,
  spotsRequested,
  negotiatedRate = null
) => {
  const diffMs = endTime.getTime() - startTime.getTime();
  const hours = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60)));
  const hourlyRateAtBooking =
    negotiatedRate !== null && negotiatedRate !== undefined ? negotiatedRate : listing.hourlyRate;
  const totalPrice = Math.round(hours * hourlyRateAtBooking * spotsRequested);

  return {
    hours,
    hourlyRateAtBooking,
    totalPrice,
    currency: listing.currency || 'INR',
  };
};

/**
 * Concurrency-Safe Booking Confirmation
 *
 * Uses MongoDB multi-document transactions with atomic write serialization
 * on the ParkingListing document to eliminate race conditions and double bookings.
 *
 * @param {string} bookingId
 * @param {string} providerId
 * @param {string} providerResponse
 * @returns {Promise<Booking>}
 */
export const confirmBookingWithLock = async (
  bookingId,
  providerId,
  providerResponse = ''
) => {
  const maxRetries = 3;
  let attempt = 0;

  while (attempt < maxRetries) {
    const session = await mongoose.startSession();
    try {
      session.startTransaction();

      // 1. Fetch booking inside transaction
      const booking = await Booking.findById(bookingId).session(session);
      if (!booking) {
        const err = new Error('Booking not found');
        err.statusCode = 404;
        throw err;
      }

      // Verify provider ownership
      if (booking.provider.toString() !== providerId.toString()) {
        const err = new Error('Access denied: You do not own the listing for this booking');
        err.statusCode = 403;
        throw err;
      }

      // Check current lifecycle state: only REQUESTED can be confirmed
      if (booking.status !== 'REQUESTED') {
        const err = new Error(
          `Cannot confirm booking with status '${booking.status}'. Only REQUESTED bookings can be confirmed.`
        );
        err.statusCode = 400;
        throw err;
      }

      // 2. ATOMIC SERIALIZATION POINT on ParkingListing:
      // Taking an exclusive write lock on the listing document serializes all concurrent
      // confirmation attempts for this parking location.
      const lockedListing = await ParkingListing.findOneAndUpdate(
        { _id: booking.listing },
        { $set: { lastBookingActionAt: new Date() } },
        { new: true, session }
      );

      if (!lockedListing) {
        const err = new Error('Associated parking listing not found');
        err.statusCode = 404;
        throw err;
      }

      if (lockedListing.status !== 'APPROVED') {
        const err = new Error('Associated parking listing is no longer approved');
        err.statusCode = 400;
        throw err;
      }

      // 3. Re-verify capacity inside the serialized transaction
      const { availableSpots, isAvailable, bookedSpots } = await checkAvailability(
        booking.listing,
        booking.startTime,
        booking.endTime,
        booking.spotsRequested,
        session
      );

      if (!isAvailable) {
        const err = new Error(
          `Capacity conflict: only ${availableSpots} spot(s) currently available during this time slot (${booking.spotsRequested} requested, ${bookedSpots} already confirmed)`
        );
        err.statusCode = 409;
        throw err;
      }

      // 4. Update and persist booking confirmation
      booking.status = 'CONFIRMED';
      booking.confirmedAt = new Date();
      if (providerResponse && typeof providerResponse === 'string') {
        booking.providerResponse = providerResponse.trim();
      }

      await booking.save({ session });

      // 5. Commit transaction atomically
      await session.commitTransaction();
      return booking;
    } catch (error) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }

      const isTransient =
        Boolean(error.hasErrorLabel && error.hasErrorLabel('TransientTransactionError'));
      const isWriteConflict =
        Boolean((error.message && error.message.includes('WriteConflict')) || error.code === 112);

      // Retry on transient write conflict with exponential backoff
      if ((isTransient || isWriteConflict) && attempt < maxRetries - 1) {
        attempt++;
        await new Promise((resolve) =>
          setTimeout(resolve, 80 * Math.pow(2, attempt) + Math.random() * 40)
        );
        continue;
      }

      // If retries exhausted due to write conflict, treat as concurrency capacity conflict (409)
      if (isTransient || isWriteConflict) {
        const conflictErr = new Error('Concurrent booking action detected. Please retry your request.');
        conflictErr.statusCode = 409;
        throw conflictErr;
      }

      throw error;
    } finally {
      await session.endSession();
    }
  }
};

/**
 * Idempotently reconciles and marks confirmed bookings whose scheduled endTime
 * has passed as COMPLETED.
 *
 * @param {Object} filter - Optional additional filters (e.g. { finder: userId } or { provider: userId })
 * @returns {Promise<number>} Number of bookings transitioned to COMPLETED
 */
export const autoCompleteExpiredBookings = async (filter = {}) => {
  try {
    const now = new Date();
    const query = {
      ...filter,
      status: 'CONFIRMED',
      endTime: { $lte: now },
    };

    const result = await Booking.updateMany(query, {
      $set: {
        status: 'COMPLETED',
        completedAt: now,
      },
    });

    return result.modifiedCount || 0;
  } catch (err) {
    console.error('⚠️ [BookingService] Error in autoCompleteExpiredBookings:', err.message);
    return 0;
  }
};

export default {
  calculateOccupiedSpots,
  checkAvailability,
  calculateBookingPrice,
  confirmBookingWithLock,
  autoCompleteExpiredBookings,
};

