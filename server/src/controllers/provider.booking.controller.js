import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import { confirmBookingWithLock, autoCompleteExpiredBookings } from '../services/booking.service.js';
import { createAndSendNotification } from '../services/notification.service.js';

/**
 * @desc    Retrieve incoming bookings for the authenticated provider
 * @route   GET /api/provider/bookings
 * @access  Private (PROVIDER role only)
 */
export const getProviderBookings = async (req, res, next) => {
  try {
    // Reconcile and auto-complete any overdue confirmed bookings for this provider
    await autoCompleteExpiredBookings({ provider: req.user._id });

    const { status, listingId, page = 1, limit = 10 } = req.query;

    const query = { provider: req.user._id };
    if (status) {
      query.status = status;
    }
    if (listingId && mongoose.Types.ObjectId.isValid(listingId)) {
      query.listing = listingId;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [bookings, total] = await Promise.all([
      Booking.find(query)
        .populate('listing', 'title address city hourlyRate totalSpots')
        .populate('finder', 'name email')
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
 * @desc    Retrieve single booking detail belonging to the authenticated provider
 * @route   GET /api/provider/bookings/:id
 * @access  Private (PROVIDER role only)
 */
export const getProviderBookingById = async (req, res, next) => {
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
      .populate('finder', 'name email');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found.',
      });
    }

    // Provider ownership check
    if (booking.provider.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You do not own the listing for this booking.',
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
 * @desc    Accept a booking request (Concurrency-safe capacity recheck & lock)
 * @route   PATCH /api/provider/bookings/:id/accept
 * @access  Private (PROVIDER role only)
 */
export const acceptBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID format.',
      });
    }

    const { providerResponse } = req.body;

    const confirmedBooking = await confirmBookingWithLock(
      id,
      req.user._id,
      providerResponse
    );

    // Realtime notification to finder on booking confirmation
    try {
      await createAndSendNotification({
        recipient: confirmedBooking.finder,
        type: 'BOOKING_CONFIRMED',
        title: 'Booking Confirmed!',
        message: `Your booking request #${confirmedBooking._id.toString().slice(-6)} has been approved by the host. You can now proceed to payment.`,
        data: {
          bookingId: confirmedBooking._id,
          totalPrice: confirmedBooking.totalPrice,
          startTime: confirmedBooking.startTime,
          endTime: confirmedBooking.endTime,
        },
        relatedBooking: confirmedBooking._id,
      });
    } catch (notifErr) {
      console.error('⚠️ [Notification] Failed to create confirm notification:', notifErr.message);
    }

    return res.status(200).json({
      success: true,
      message: 'Booking accepted and confirmed successfully.',
      booking: confirmedBooking,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reject a booking request
 * @route   PATCH /api/provider/bookings/:id/reject
 * @access  Private (PROVIDER role only)
 */
export const rejectBooking = async (req, res, next) => {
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

    // Provider ownership check
    if (booking.provider.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You do not own the listing for this booking.',
      });
    }

    // Only REQUESTED bookings can be rejected
    if (booking.status !== 'REQUESTED') {
      return res.status(400).json({
        success: false,
        message: `Cannot reject a booking in '${booking.status}' status. Only REQUESTED bookings can be rejected.`,
      });
    }

    booking.status = 'REJECTED';
    if (req.body.providerResponse && typeof req.body.providerResponse === 'string') {
      booking.providerResponse = req.body.providerResponse.trim();
    }

    await booking.save();

    // Realtime notification to finder on booking rejection
    try {
      await createAndSendNotification({
        recipient: booking.finder,
        type: 'BOOKING_REJECTED',
        title: 'Booking Request Declined',
        message: `Your booking request #${booking._id.toString().slice(-6)} was declined by the host.${booking.providerResponse ? ` Note: "${booking.providerResponse}"` : ''}`,
        data: {
          bookingId: booking._id,
          providerResponse: booking.providerResponse,
        },
        relatedBooking: booking._id,
      });
    } catch (notifErr) {
      console.error('⚠️ [Notification] Failed to create reject notification:', notifErr.message);
    }

    return res.status(200).json({
      success: true,
      message: 'Booking request rejected.',
      booking,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark a confirmed booking as completed (Provider side)
 * @route   PATCH /api/provider/bookings/:id/complete
 * @access  Private (PROVIDER role only)
 */
export const completeProviderBooking = async (req, res, next) => {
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

    if (booking.provider.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You do not own the listing for this booking.',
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
  getProviderBookings,
  getProviderBookingById,
  acceptBooking,
  rejectBooking,
  completeProviderBooking,
};

