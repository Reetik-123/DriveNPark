import mongoose from 'mongoose';
import Payment from '../models/Payment.js';
import paymentService from '../services/payment.service.js';
import { validateRefundInput } from '../validators/payment.validator.js';

/**
 * @desc    Retrieve all marketplace payment records with optional filters
 * @route   GET /api/admin/payments
 * @access  Private (ADMIN role only)
 */
export const getAllPayments = async (req, res, next) => {
  try {
    const { status, finderId, bookingId, page = 1, limit = 10 } = req.query;

    const query = {};
    if (status) {
      query.paymentStatus = status;
    }
    if (finderId && mongoose.Types.ObjectId.isValid(finderId)) {
      query.finder = finderId;
    }
    if (bookingId && mongoose.Types.ObjectId.isValid(bookingId)) {
      query.booking = bookingId;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [payments, total] = await Promise.all([
      Payment.find(query)
        .populate('finder', 'name email')
        .populate('booking', 'startTime endTime totalPrice status')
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
 * @desc    Retrieve details of any payment by ID
 * @route   GET /api/admin/payments/:id
 * @access  Private (ADMIN role only)
 */
export const getAdminPaymentById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment ID format.',
      });
    }

    const payment = await Payment.findById(id)
      .populate('finder', 'name email')
      .populate({
        path: 'booking',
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

    return res.status(200).json({
      success: true,
      payment,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Execute simulated administrative refund
 * @route   POST /api/admin/payments/:id/refund
 * @access  Private (ADMIN role only)
 */
export const refundPayment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment ID format.',
      });
    }

    const { isValid, errors } = validateRefundInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const refundedPayment = await paymentService.refundPaymentByAdmin({
      paymentId: id,
      adminId: req.user._id,
      reason: req.body.reason,
    });

    return res.status(200).json({
      success: true,
      message: 'Payment simulated refund executed successfully.',
      payment: refundedPayment,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Retrieve history of all refunded payments
 * @route   GET /api/admin/payments/refunds
 * @access  Private (ADMIN role only)
 */
export const getRefundHistory = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const query = { paymentStatus: 'REFUNDED' };

    const [refunds, total] = await Promise.all([
      Payment.find(query)
        .populate('finder', 'name email')
        .populate('refundDetails.refundedBy', 'name email')
        .populate('booking', 'startTime endTime totalPrice')
        .sort({ 'refundDetails.refundedAt': -1 })
        .skip(skip)
        .limit(limitNum),
      Payment.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      refunds,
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

export default {
  getAllPayments,
  getAdminPaymentById,
  refundPayment,
  getRefundHistory,
};

