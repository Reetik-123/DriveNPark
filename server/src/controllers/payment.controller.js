import mongoose from 'mongoose';
import Payment from '../models/Payment.js';
import paymentService from '../services/payment.service.js';
import {
  validateInitiatePaymentInput,
  validateProcessPaymentInput,
  validateRetryPaymentInput,
} from '../validators/payment.validator.js';

/**
 * @desc    Initiate payment for a confirmed booking
 * @route   POST /api/payments/initiate
 * @access  Private (FINDER role only)
 */
export const initiatePayment = async (req, res, next) => {
  try {
    const { isValid, errors } = validateInitiatePaymentInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    // Support both header and body idempotency key
    const idempotencyKey =
      req.headers['x-idempotency-key'] ||
      req.headers['idempotency-key'] ||
      req.body.idempotencyKey;

    const { bookingId, paymentMethod } = req.body;

    const payment = await paymentService.initiateBookingPayment({
      bookingId,
      finderId: req.user._id,
      paymentMethod,
      idempotencyKey,
    });

    return res.status(201).json({
      success: true,
      message: 'Payment order initiated successfully.',
      payment,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Process simulated payment outcome
 * @route   POST /api/payments/process
 * @access  Private (FINDER role only)
 */
export const processPayment = async (req, res, next) => {
  try {
    const { isValid, errors } = validateProcessPaymentInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const { paymentId, simulationOutcome, failureReason } = req.body;

    const payment = await paymentService.processSimulatedPayment({
      paymentId,
      finderId: req.user._id,
      simulationOutcome,
      failureReason,
    });

    return res.status(200).json({
      success: true,
      message:
        payment.paymentStatus === 'SUCCESS'
          ? 'Payment processed and verified successfully.'
          : 'Payment transaction failed.',
      payment,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Retry a failed payment
 * @route   POST /api/payments/:id/retry
 * @access  Private (FINDER role only)
 */
export const retryPayment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment ID format.',
      });
    }

    const { isValid, errors } = validateRetryPaymentInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const payment = await paymentService.retryFailedPayment({
      paymentId: id,
      finderId: req.user._id,
      paymentMethod: req.body.paymentMethod,
    });

    return res.status(200).json({
      success: true,
      message: 'Payment intent reset. Ready for re-attempt.',
      payment,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Retrieve payment history of authenticated finder
 * @route   GET /api/payments/my
 * @access  Private (FINDER role only)
 */
export const getMyPayments = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    const query = { finder: req.user._id };
    if (status) {
      query.paymentStatus = status;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [payments, total] = await Promise.all([
      Payment.find(query)
        .populate({
          path: 'booking',
          select: 'startTime endTime spotsRequested totalPrice status listing',
          populate: {
            path: 'listing',
            select: 'title address city',
          },
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Payment.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      payments,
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
 * @desc    Retrieve single payment detail by ID
 * @route   GET /api/payments/:id
 * @access  Private (Finder owner or Admin)
 */
export const getPaymentById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment ID format.',
      });
    }

    const payment = await Payment.findById(id).populate({
      path: 'booking',
      select: 'startTime endTime spotsRequested totalPrice status listing',
      populate: {
        path: 'listing',
        select: 'title address city',
      },
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment record not found.',
      });
    }

    // Authorization check: Only the owning finder or an ADMIN can view details
    const isOwner = payment.finder.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'ADMIN';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You are not authorized to view this payment.',
      });
    }

    return res.status(200).json({
      success: true,
      payment,
    });
  } catch (error) {
    next(error);
  }
};

export default {
  initiatePayment,
  processPayment,
  retryPayment,
  getMyPayments,
  getPaymentById,
};

