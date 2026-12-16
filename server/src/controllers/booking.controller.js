import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import ParkingListing from '../models/ParkingListing.js';
import ProviderProfile from '../models/ProviderProfile.js';
import Negotiation from '../models/Negotiation.js';
import {
  checkAvailability,
  calculateBookingPrice,
  autoCompleteExpiredBookings,
} from '../services/booking.service.js';
import { validateBookingRequestInput } from '../validators/booking.validator.js';
import { createAndSendNotification } from '../services/notification.service.js';

/**
 * @desc    Create a new booking request for an approved parking spot
 * @route   POST /api/bookings
 * @access  Private (FINDER role only)
 */
export const createBooking = async (req, res, next) => {
  try {
    const { isValid, errors } = validateBookingRequestInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const { listingId, startTime, endTime, spotsRequested, negotiationId } = req.body;
    const start = new Date(startTime);
    const end = new Date(endTime);

    // 1. Fetch listing
    const listing = await ParkingListing.findById(listingId);
    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Parking listing not found.',
      });
    }

    // 2. Enforce APPROVED listing status
    if (listing.status !== 'APPROVED') {
      return res.status(400).json({
        success: false,
        message: 'This parking listing is not approved for reservations.',
      });
    }

    // 3. Prevent provider from booking their own listing
    if (listing.provider.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot book your own parking listing.',
      });
    }

    // 4. Verify provider profile is VERIFIED
    const providerProfile = await ProviderProfile.findOne({
      user: listing.provider,
    });
    if (!providerProfile || providerProfile.verificationStatus !== 'VERIFIED') {
      return res.status(400).json({
        success: false,
        message:
          'This parking listing belongs to a provider whose profile is not verified yet.',
      });
    }

    // 5. Initial capacity availability check
    const { availableSpots, isAvailable, bookedSpots } = await checkAvailability(
      listing._id,
      start,
      end,
      spotsRequested
    );

    if (!isAvailable) {
      return res.status(409).json({
        success: false,
        message: `Requested spots (${spotsRequested}) exceed available capacity (${availableSpots} spot(s) remaining during this interval).`,
        availableSpots,
        bookedSpots,
      });
    }

    // 6. If negotiationId is supplied, validate negotiation
    let negotiatedRate = null;
    let negotiationDoc = null;

    if (negotiationId) {
      if (!mongoose.Types.ObjectId.isValid(negotiationId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid negotiation ID format.',
        });
      }

      negotiationDoc = await Negotiation.findById(negotiationId);
      if (!negotiationDoc) {
        return res.status(404).json({
          success: false,
          message: 'Price negotiation record not found.',
        });
      }

      if (negotiationDoc.finder.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: You can only use your own accepted negotiations for booking.',
        });
      }

      if (negotiationDoc.listing.toString() !== listing._id.toString()) {
        return res.status(400).json({
          success: false,
          message: 'Negotiation does not match the requested parking listing.',
        });
      }

      if (negotiationDoc.isExpired()) {
        negotiationDoc.status = 'EXPIRED';
        await negotiationDoc.save();
        return res.status(400).json({
          success: false,
          message: 'This price negotiation has expired.',
        });
      }

      if (negotiationDoc.status !== 'ACCEPTED') {
        return res.status(400).json({
          success: false,
          message: `Cannot book using a negotiation in '${negotiationDoc.status}' status. Negotiation must be ACCEPTED.`,
        });
      }

      if (negotiationDoc.booking) {
        return res.status(400).json({
          success: false,
          message: 'This negotiation has already been used for an existing booking.',
        });
      }

      negotiatedRate = negotiationDoc.agreedHourlyRate;
    }

    // 7. Calculate locked pricing at time of booking
    const { hourlyRateAtBooking, totalPrice, currency } = calculateBookingPrice(
      listing,
      start,
      end,
      spotsRequested,
      negotiatedRate
    );

    // 8. Create booking in REQUESTED state
    const booking = new Booking({
      finder: req.user._id,
      provider: listing.provider,
      listing: listing._id,
      startTime: start,
      endTime: end,
      spotsRequested,
      hourlyRateAtBooking,
      totalPrice,
      currency,
      status: 'REQUESTED',
      negotiation: negotiationDoc ? negotiationDoc._id : null,
      isNegotiated: Boolean(negotiationDoc),
      originalListingHourlyRate: negotiationDoc ? listing.hourlyRate : null,
    });

    await booking.save();

    if (negotiationDoc) {
      negotiationDoc.booking = booking._id;
      await negotiationDoc.save();
    }

    // Realtime notification to provider
    try {
      await createAndSendNotification({
        recipient: booking.provider,
        type: 'BOOKING_REQUESTED',
        title: 'New Booking Request',
        message: `${req.user.name || 'A driver'} requested to book "${listing.title}" for ${booking.spotsRequested} spot(s).`,
        data: {
          bookingId: booking._id,
          listingTitle: listing.title,
          spotsRequested: booking.spotsRequested,
          totalPrice: booking.totalPrice,
          isNegotiated: booking.isNegotiated,
        },
        relatedBooking: booking._id,
      });
    } catch (notifErr) {
      console.error('⚠️ [Notification] Failed to create booking notification:', notifErr.message);
    }

    return res.status(201).json({
      success: true,
      message: 'Booking request submitted successfully.',
      booking,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Retrieve the authenticated finder's booking history
 * @route   GET /api/bookings/my
 * @access  Private (FINDER role only)
 */
export const getMyBookings = async (req, res, next) => {
  try {
    // Reconcile and auto-complete any overdue confirmed bookings for this finder
    await autoCompleteExpiredBookings({ finder: req.user._id });

    const { status, page = 1, limit = 10 } = req.query;

    const query = { finder: req.user._id };
    if (status) {
      query.status = status;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [bookings, total] = await Promise.all([
      Booking.find(query)
        .populate('listing', 'title address city location hourlyRate parkingType')
        .populate('provider', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Booking.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      bookings,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Retrieve details of a single booking by ID (owned by finder)
 * @route   GET /api/bookings/:id
 * @access  Private (FINDER role only)
 */
export const getMyBookingById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID format.',
      });
    }

    const booking = await Booking.findById(id)
      .populate('listing')
      .populate('provider', 'name email');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found.',
      });
    }

    // Ownership check
    if (booking.finder.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You do not own this booking.',
      });
    }

    return res.status(200).json({
      success: true,
      booking,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Cancel an eligible booking (REQUESTED or CONFIRMED)
 * @route   PATCH /api/bookings/:id/cancel
 * @access  Private (FINDER role only)
 */
export const cancelMyBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID format.',
      });
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found.',
      });
    }

    // Ownership check
    if (booking.finder.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You do not own this booking.',
      });
    }

    // Allowed lifecycle transitions for finder cancellation
    if (booking.status !== 'REQUESTED' && booking.status !== 'CONFIRMED') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a booking in '${booking.status}' status.`,
      });
    }

    booking.status = 'CANCELLED';
    booking.cancelledAt = new Date();
    if (req.body.cancellationReason && typeof req.body.cancellationReason === 'string') {
      booking.cancellationReason = req.body.cancellationReason.trim();
    }

    await booking.save();

    // Realtime notification to provider on cancellation
    try {
      await createAndSendNotification({
        recipient: booking.provider,
        type: 'BOOKING_CANCELLED',
        title: 'Booking Cancelled',
        message: `Booking #${booking._id.toString().slice(-6)} was cancelled by the driver.${booking.cancellationReason ? ` Reason: "${booking.cancellationReason}"` : ''}`,
        data: {
          bookingId: booking._id,
          cancellationReason: booking.cancellationReason,
        },
        relatedBooking: booking._id,
      });
    } catch (notifErr) {
      console.error('⚠️ [Notification] Failed to create cancellation notification:', notifErr.message);
    }

    return res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully.',
      booking,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark a confirmed booking as completed (Finder side)
 * @route   PATCH /api/bookings/:id/complete
 * @access  Private (FINDER role only)
 */
export const completeMyBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID format.',
      });
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found.',
      });
    }

    if (booking.finder.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You do not own this booking.',
      });
    }

    if (booking.status === 'COMPLETED') {
      return res.status(200).json({
        success: true,
        message: 'Booking is already completed.',
        booking,
      });
    }

    if (booking.status !== 'CONFIRMED') {
      return res.status(400).json({
        success: false,
        message: `Cannot mark a booking in '${booking.status}' status as completed. Only CONFIRMED bookings can be completed.`,
      });
    }

    booking.status = 'COMPLETED';
    booking.completedAt = new Date();
    await booking.save();

    return res.status(200).json({
      success: true,
      message: 'Booking marked as completed.',
      booking,
    });
  } catch (error) {
    next(error);
  }
};

export default {
  createBooking,
  getMyBookings,
  getMyBookingById,
  cancelMyBooking,
  completeMyBooking,
};

