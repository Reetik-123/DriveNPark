import mongoose from 'mongoose';
import Review from '../models/Review.js';
import Booking from '../models/Booking.js';
import { createAndSendNotification } from './notification.service.js';

/**
 * Submit a review for a completed booking
 *
 * @param {Object} params
 * @param {string|mongoose.Types.ObjectId} params.bookingId
 * @param {Object} params.reviewer - Authenticated User document
 * @param {number} params.rating - 1 to 5
 * @param {string} [params.comment] - Optional written feedback
 * @returns {Promise<Review>}
 */
export const createReview = async ({ bookingId, reviewer, rating, comment = '' }) => {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    const error = new Error('Invalid booking ID format.');
    error.statusCode = 400;
    throw error;
  }

  const booking = await Booking.findById(bookingId)
    .populate('finder', 'name email')
    .populate('provider', 'name email')
    .populate('listing', 'title address city');

  if (!booking) {
    const error = new Error('Booking not found.');
    error.statusCode = 404;
    throw error;
  }

  // 1. Enforce that booking status is strictly COMPLETED
  if (booking.status !== 'COMPLETED') {
    const error = new Error(
      `Reviews can only be submitted for completed bookings. Current status is '${booking.status}'.`
    );
    error.statusCode = 400;
    throw error;
  }

  // 2. Enforce that only booking participants can submit reviews
  const reviewerIdStr = reviewer._id.toString();
  const finderIdStr = booking.finder._id ? booking.finder._id.toString() : booking.finder.toString();
  const providerIdStr = booking.provider._id ? booking.provider._id.toString() : booking.provider.toString();

  let reviewerRole = null;
  let revieweeId = null;

  if (reviewerIdStr === finderIdStr) {
    reviewerRole = 'FINDER';
    revieweeId = booking.provider._id || booking.provider;
  } else if (reviewerIdStr === providerIdStr) {
    reviewerRole = 'PROVIDER';
    revieweeId = booking.finder._id || booking.finder;
  } else {
    const error = new Error('Access denied: You are not a participant in this booking.');
    error.statusCode = 403;
    throw error;
  }

  // 3. Prevent self-review
  if (reviewerIdStr === revieweeId.toString()) {
    const error = new Error('Users cannot review themselves.');
    error.statusCode = 400;
    throw error;
  }

  // 4. Enforce one review per participant per booking
  const existingReview = await Review.findOne({
    booking: booking._id,
    reviewer: reviewer._id,
  });

  if (existingReview) {
    const error = new Error('You have already submitted a review for this booking.');
    error.statusCode = 409;
    throw error;
  }

  // 5. Create and persist review
  const review = new Review({
    booking: booking._id,
    listing: booking.listing._id || booking.listing,
    reviewer: reviewer._id,
    reviewerRole,
    reviewee: revieweeId,
    rating,
    comment: (comment || '').trim(),
  });

  await review.save();

  // 6. Realtime notification to reviewee
  try {
    const roleLabel = reviewerRole === 'FINDER' ? 'Driver' : 'Host';
    await createAndSendNotification({
      recipient: revieweeId,
      type: 'REVIEW_RECEIVED',
      title: 'New Review Received ⭐',
      message: `${reviewer.name || roleLabel} gave you a ${rating}-star review for booking #${booking._id.toString().slice(-6)}.${review.comment ? ` "${review.comment.slice(0, 100)}..."` : ''}`,
      data: {
        reviewId: review._id,
        bookingId: booking._id,
        rating,
        reviewerRole,
      },
      relatedBooking: booking._id,
      relatedReview: review._id,
    });
  } catch (notifErr) {
    console.error('⚠️ [ReviewService] Non-fatal notification error:', notifErr.message);
  }

  return Review.findById(review._id)
    .populate('reviewer', 'name role')
    .populate('reviewee', 'name role')
    .populate('listing', 'title address city');
};

/**
 * Retrieve paginated reviews and average rating for a parking listing
 *
 * @param {string|mongoose.Types.ObjectId} listingId
 * @param {Object} options
 * @returns {Promise<{ reviews: Review[], averageRating: number, totalReviews: number, pagination: Object }>}
 */
export const getListingReviews = async (listingId, options = {}) => {
  if (!mongoose.Types.ObjectId.isValid(listingId)) {
    const error = new Error('Invalid listing ID format.');
    error.statusCode = 400;
    throw error;
  }

  const page = Math.max(1, parseInt(options.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(options.limit, 10) || 10));
  const skip = (page - 1) * limit;

  const matchFilter = {
    listing: new mongoose.Types.ObjectId(listingId),
    reviewerRole: 'FINDER', // Listings are reviewed by Finders
  };

  const [reviews, stats] = await Promise.all([
    Review.find(matchFilter)
      .populate('reviewer', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Review.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 },
        },
      },
    ]),
  ]);

  const totalReviews = stats.length > 0 ? stats[0].totalReviews : 0;
  const rawAvg = stats.length > 0 ? stats[0].avgRating : 0;
  const averageRating = Math.round(rawAvg * 10) / 10;

  return {
    reviews,
    averageRating,
    totalReviews,
    pagination: {
      page,
      limit,
      total: totalReviews,
      totalPages: Math.ceil(totalReviews / limit),
    },
  };
};

/**
 * Retrieve reviews for a user (either received as reviewee or given as reviewer)
 *
 * @param {string|mongoose.Types.ObjectId} userId
 * @param {Object} options
 * @returns {Promise<{ reviews: Review[], averageRating: number, totalReviews: number, pagination: Object }>}
 */
export const getUserReviews = async (userId, options = {}) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    const error = new Error('Invalid user ID format.');
    error.statusCode = 400;
    throw error;
  }

  const { type = 'received' } = options;
  const page = Math.max(1, parseInt(options.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(options.limit, 10) || 10));
  const skip = (page - 1) * limit;

  const matchFilter =
    type === 'given'
      ? { reviewer: new mongoose.Types.ObjectId(userId) }
      : { reviewee: new mongoose.Types.ObjectId(userId) };

  const [reviews, stats] = await Promise.all([
    Review.find(matchFilter)
      .populate('reviewer', 'name role')
      .populate('reviewee', 'name role')
      .populate('listing', 'title address city')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Review.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 },
        },
      },
    ]),
  ]);

  const totalReviews = stats.length > 0 ? stats[0].totalReviews : 0;
  const rawAvg = stats.length > 0 ? stats[0].avgRating : 0;
  const averageRating = Math.round(rawAvg * 10) / 10;

  return {
    reviews,
    averageRating,
    totalReviews,
    pagination: {
      page,
      limit,
      total: totalReviews,
      totalPages: Math.ceil(totalReviews / limit),
    },
  };
};

/**
 * Update an existing review (only the original reviewer can update their review)
 *
 * @param {string|mongoose.Types.ObjectId} reviewId
 * @param {string|mongoose.Types.ObjectId} userId
 * @param {Object} updates
 * @returns {Promise<Review>}
 */
export const updateReview = async (reviewId, userId, { rating, comment }) => {
  if (!mongoose.Types.ObjectId.isValid(reviewId)) {
    const error = new Error('Invalid review ID format.');
    error.statusCode = 400;
    throw error;
  }

  const review = await Review.findById(reviewId);
  if (!review) {
    const error = new Error('Review not found.');
    error.statusCode = 404;
    throw error;
  }

  // Prevent modifying another user's review
  if (review.reviewer.toString() !== userId.toString()) {
    const error = new Error('Access denied: You cannot alter another user’s review.');
    error.statusCode = 403;
    throw error;
  }

  if (rating !== undefined && rating !== null) {
    const numRating = Number(rating);
    if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
      const error = new Error('Rating must be an integer between 1 and 5 stars.');
      error.statusCode = 400;
      throw error;
    }
    review.rating = numRating;
  }

  if (comment !== undefined && comment !== null && typeof comment === 'string') {
    review.comment = comment.trim();
  }

  await review.save();

  return Review.findById(review._id)
    .populate('reviewer', 'name role')
    .populate('reviewee', 'name role')
    .populate('listing', 'title address city');
};

