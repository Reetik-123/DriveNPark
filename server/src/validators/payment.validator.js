import mongoose from 'mongoose';

const VALID_PAYMENT_METHODS = ['UPI', 'CARD', 'NETBANKING'];

export const validateInitiatePaymentInput = (data = {}) => {
  const errors = [];
  const { bookingId, paymentMethod, idempotencyKey } = data;

  if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
    errors.push('A valid booking ID is required');
  }

  if (!paymentMethod || !VALID_PAYMENT_METHODS.includes(paymentMethod)) {
    errors.push(`Payment method is required. Valid options: ${VALID_PAYMENT_METHODS.join(', ')}`);
  }

  if (idempotencyKey !== undefined && typeof idempotencyKey !== 'string') {
    errors.push('Idempotency key must be a string');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const validateProcessPaymentInput = (data = {}) => {
  const errors = [];
  const { paymentId, simulationOutcome, failureReason } = data;

  if (!paymentId || !mongoose.Types.ObjectId.isValid(paymentId)) {
    errors.push('A valid payment ID is required');
  }

  if (simulationOutcome !== undefined && !['SUCCESS', 'FAIL'].includes(simulationOutcome)) {
    errors.push("simulationOutcome must be either 'SUCCESS' or 'FAIL'");
  }

  if (failureReason !== undefined && typeof failureReason !== 'string') {
    errors.push('failureReason must be a string');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const validateRetryPaymentInput = (data = {}) => {
  const errors = [];
  const { paymentMethod } = data;

  if (paymentMethod !== undefined && !VALID_PAYMENT_METHODS.includes(paymentMethod)) {
    errors.push(`Payment method must be one of: ${VALID_PAYMENT_METHODS.join(', ')}`);
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const validateRefundInput = (data = {}) => {
  const errors = [];
  const { reason } = data;

  if (reason !== undefined && typeof reason !== 'string') {
    errors.push('Refund reason must be a string');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export default {
  validateInitiatePaymentInput,
  validateProcessPaymentInput,
  validateRetryPaymentInput,
  validateRefundInput,
};

