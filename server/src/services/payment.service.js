import mongoose from 'mongoose';
import Payment from '../models/Payment.js';
import Booking from '../models/Booking.js';
import mockPaymentAdapter from './mockPayment.adapter.js';

/**
 * Payment Service
 * Orchestrates business rules, booking validation, transactions, and the mock payment adapter.
 */

/**
 * Initiate a payment intent for a confirmed booking
 */
export const initiateBookingPayment = async ({
  bookingId,
  finderId,
  paymentMethod,
  idempotencyKey = null,
}) => {
  // 1. Fetch booking
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    const error = new Error('Booking not found');
    error.statusCode = 404;
    throw error;
  }

  // 2. Verify ownership
  if (booking.finder.toString() !== finderId.toString()) {
    const error = new Error('Access denied: You can only initiate payment for your own booking');
    error.statusCode = 403;
    throw error;
  }

  // 3. Verify booking status is CONFIRMED
  if (booking.status !== 'CONFIRMED') {
    const error = new Error(
      `Cannot initiate payment. Only CONFIRMED bookings can be paid for (current status: '${booking.status}').`
    );
    error.statusCode = 400;
    throw error;
  }

  // 4. Verify no successful or refunded payment exists for this booking
  const existingCompletedPayment = await Payment.findOne({
    booking: booking._id,
    paymentStatus: { $in: ['SUCCESS', 'REFUNDED'] },
  });
  if (existingCompletedPayment) {
    if (existingCompletedPayment.paymentStatus === 'REFUNDED') {
      const error = new Error(
        'This booking has been refunded. Re-payment for refunded bookings is prohibited.'
      );
      error.statusCode = 400;
      throw error;
    }
    const error = new Error('This booking has already been successfully paid.');
    error.statusCode = 400;
    throw error;
  }

  // 5. Idempotency handling
  const cleanKey = idempotencyKey && typeof idempotencyKey === 'string' ? idempotencyKey.trim() : null;
  if (cleanKey) {
    const existingPayment = await Payment.findOne({
      finder: finderId,
      idempotencyKey: cleanKey,
    });
    if (existingPayment) {
      // Validate that the request parameters match the existing key
      if (
        existingPayment.booking.toString() !== bookingId.toString() ||
        existingPayment.paymentMethod !== paymentMethod
      ) {
        const error = new Error(
          'Idempotency conflict: A request with this idempotency key already exists with different parameters.'
        );
        error.statusCode = 409;
        throw error;
      }
      return existingPayment;
    }
  }

  // 6. Security rule: Read amount & currency strictly from DB booking record
  const amount = booking.totalPrice;
  const currency = booking.currency || 'INR';

  // 7. Generate mock order via adapter
  const order = mockPaymentAdapter.createOrder({
    amount,
    currency,
    bookingId: booking._id,
  });

  // 8. Create Payment record in INITIATED status
  const payment = new Payment({
    booking: booking._id,
    finder: finderId,
    amount,
    currency,
    paymentMethod,
    paymentStatus: 'INITIATED',
    mockOrderId: order.mockOrderId,
    idempotencyKey: cleanKey,
  });

  try {
    await payment.save();
    return payment;
  } catch (err) {
    // Gracefully handle concurrent duplicate idempotency key or booking collisions
    if (err.code === 11000) {
      if (cleanKey) {
        const racePayment = await Payment.findOne({
          finder: finderId,
          idempotencyKey: cleanKey,
        });
        if (racePayment) {
          if (
            racePayment.booking.toString() !== bookingId.toString() ||
            racePayment.paymentMethod !== paymentMethod
          ) {
            const error = new Error(
              'Idempotency conflict: A request with this idempotency key already exists with different parameters.'
            );
            error.statusCode = 409;
            throw error;
          }
          return racePayment;
        }
      }
      const duplicateError = new Error('A payment for this booking or idempotency key is already being processed.');
      duplicateError.statusCode = 409;
      throw duplicateError;
    }
    throw err;
  }
};

/**
 * Process a simulated payment transaction
 */
export const processSimulatedPayment = async ({
  paymentId,
  finderId,
  simulationOutcome = 'SUCCESS',
  failureReason = null,
}) => {
  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    // 1. Fetch payment
    const payment = await Payment.findById(paymentId).session(session);
    if (!payment) {
      const error = new Error('Payment record not found');
      error.statusCode = 404;
      throw error;
    }

    // 2. Verify ownership
    if (payment.finder.toString() !== finderId.toString()) {
      const error = new Error('Access denied: You do not own this payment record');
      error.statusCode = 403;
      throw error;
    }

    // 3. Idempotency & state checks
    if (payment.paymentStatus === 'SUCCESS') {
      await session.commitTransaction();
      return payment;
    }

    if (payment.paymentStatus === 'REFUNDED') {
      const error = new Error('Cannot process payment: transaction has already been refunded');
      error.statusCode = 400;
      throw error;
    }

    // Allowed transition states: INITIATED or FAILED (retry)
    if (payment.paymentStatus !== 'INITIATED' && payment.paymentStatus !== 'FAILED') {
      const error = new Error(
        `Cannot process payment from current status '${payment.paymentStatus}'.`
      );
      error.statusCode = 400;
      throw error;
    }

    // 4. Double check no other payment for this booking succeeded or was refunded in the meantime
    const otherTerminal = await Payment.findOne({
      booking: payment.booking,
      paymentStatus: { $in: ['SUCCESS', 'REFUNDED'] },
      _id: { $ne: payment._id },
    }).session(session);

    if (otherTerminal) {
      const msg =
        otherTerminal.paymentStatus === 'REFUNDED'
          ? 'Cannot process payment: this booking has already been refunded.'
          : 'Duplicate payment prevented: This booking has already been paid for by another transaction.';
      const error = new Error(msg);
      error.statusCode = 400;
      throw error;
    }

    // 5. Delegate execution to mock adapter
    const result = mockPaymentAdapter.processPayment({
      mockOrderId: payment.mockOrderId,
      amount: payment.amount,
      currency: payment.currency,
      paymentMethod: payment.paymentMethod,
      simulationOutcome,
      failureReason,
    });

    // 6. Update payment record based on gateway simulation result
    if (result.success) {
      payment.paymentStatus = 'SUCCESS';
      payment.mockPaymentId = result.mockPaymentId;
      payment.transactionId = result.transactionId;
      payment.failureReason = null;
    } else {
      payment.paymentStatus = 'FAILED';
      payment.mockPaymentId = result.mockPaymentId;
      payment.failureReason = result.failureReason;
    }

    try {
      await payment.save({ session });
      await session.commitTransaction();
      return payment;
    } catch (saveError) {
      // Gracefully handle MongoDB duplicate key (E11000) from concurrent SUCCESS payments
      if (saveError.code === 11000) {
        const error = new Error('Duplicate payment prevented: This booking has already been successfully paid.');
        error.statusCode = 400;
        throw error;
      }
      throw saveError;
    }
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

/**
 * Retry a failed payment
 */
export const retryFailedPayment = async ({ paymentId, finderId, paymentMethod }) => {
  const payment = await Payment.findById(paymentId);
  if (!payment) {
    const error = new Error('Payment record not found');
    error.statusCode = 404;
    throw error;
  }

  if (payment.finder.toString() !== finderId.toString()) {
    const error = new Error('Access denied: You do not own this payment record');
    error.statusCode = 403;
    throw error;
  }

  if (payment.paymentStatus !== 'FAILED') {
    const error = new Error(
      `Cannot retry payment with status '${payment.paymentStatus}'. Only FAILED payments can be retried.`
    );
    error.statusCode = 400;
    throw error;
  }

  // Check booking hasn't already been paid or refunded
  const bookingTerminal = await Payment.findOne({
    booking: payment.booking,
    paymentStatus: { $in: ['SUCCESS', 'REFUNDED'] },
  });
  if (bookingTerminal) {
    const msg =
      bookingTerminal.paymentStatus === 'REFUNDED'
        ? 'Cannot retry payment: this booking has been refunded.'
        : 'This booking has already been paid successfully.';
    const error = new Error(msg);
    error.statusCode = 400;
    throw error;
  }

  // Reset to INITIATED with fresh mock order ID
  payment.paymentStatus = 'INITIATED';
  payment.mockOrderId = mockPaymentAdapter.generateMockOrderId();
  payment.mockPaymentId = null;
  payment.failureReason = null;
  if (paymentMethod) {
    payment.paymentMethod = paymentMethod;
  }

  await payment.save();
  return payment;
};

/**
 * Execute an administrative mock refund
 * Uses atomic findOneAndUpdate with state preconditions to guarantee refund concurrency safety.
 */
export const refundPaymentByAdmin = async ({ paymentId, adminId, reason }) => {
  const payment = await Payment.findById(paymentId);
  if (!payment) {
    const error = new Error('Payment record not found');
    error.statusCode = 404;
    throw error;
  }

  if (payment.paymentStatus === 'REFUNDED') {
    const error = new Error('This payment has already been refunded.');
    error.statusCode = 400;
    throw error;
  }

  if (payment.paymentStatus !== 'SUCCESS') {
    const error = new Error(
      `Cannot refund payment with status '${payment.paymentStatus}'. Only SUCCESS payments can be refunded.`
    );
    error.statusCode = 400;
    throw error;
  }

  const refundResult = mockPaymentAdapter.processRefund({
    mockPaymentId: payment.mockPaymentId,
    amount: payment.amount,
    reason,
  });

  const refundDetails = {
    refundId: refundResult.refundId,
    amount: payment.amount,
    reason: reason || 'Administrative simulated refund',
    refundedAt: new Date(),
    refundedBy: adminId,
  };

  // Concurrency-safe atomic transition: only update if still in SUCCESS status
  const updatedPayment = await Payment.findOneAndUpdate(
    { _id: paymentId, paymentStatus: 'SUCCESS' },
    {
      $set: {
        paymentStatus: 'REFUNDED',
        refundDetails,
      },
    },
    { new: true }
  );

  if (!updatedPayment) {
    const error = new Error('This payment has already been refunded by a concurrent operation.');
    error.statusCode = 400;
    throw error;
  }

  return updatedPayment;
};

export default {
  initiateBookingPayment,
  processSimulatedPayment,
  retryFailedPayment,
  refundPaymentByAdmin,
};

