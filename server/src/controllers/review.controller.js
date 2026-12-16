import mongoose from 'mongoose';
import {
  createReview,
  getListingReviews,
  getUserReviews,
  updateReview,
} from '../services/review.service.js';
import { validateReviewInput } from '../validators/safety.validator.js';

/**
 * @desc    Submit a review for a completed booking
 * @route   POST /api/reviews
 * @access  Private (FINDER or PROVIDER)
 */
export const createReviewHandler = async (req, res, next) => {
  try {
    const { isValid, errors } = validateReviewInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const { bookingId, rating, comment } = req.body;
    const review = await createReview({
      bookingId,
      reviewer: req.user,
      rating: Number(rating),
      comment,
    });

    return res.status(201).json({
      success: true,
      message: 'Review submitted successfully.',
      review,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get reviews for the authenticated user (received or given)
 * @route   GET /api/reviews/my
 * @access  Private
 */
export const getMyReviewsHandler = async (req, res, next) => {
  try {
    const { type = 'received', page = 1, limit = 10 } = req.query;
    const result = await getUserReviews(req.user._id, { type, page, limit });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get reviews and aggregate rating for a parking listing
 * @route   GET /api/reviews/listing/:listingId
 * @access  Public
 */
export const getListingReviewsHandler = async (req, res, next) => {
  try {
    const { listingId } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const result = await getListingReviews(listingId, { page, limit });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get reviews and aggregate rating for a specific user
 * @route   GET /api/reviews/user/:userId
 * @access  Public / Private
 */
export const getUserReviewsHandler = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { type = 'received', page = 1, limit = 10 } = req.query;
    const result = await getUserReviews(userId, { type, page, limit });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update own existing review
 * @route   PATCH /api/reviews/:id
 * @access  Private (Original Reviewer only)
 */
export const updateReviewHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rating, comment } = req.body;

    const review = await updateReview(id, req.user._id, { rating, comment });

    return res.status(200).json({
      success: true,
      message: 'Review updated successfully.',
      review,
    });
  } catch (error) {
    next(error);
  }
};

