import mongoose from 'mongoose';

const refundDetailsSchema = new mongoose.Schema(
  {
    refundId: {
      type: String,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    reason: {
      type: String,
      trim: true,
      default: 'Administrative simulated refund',
    },
    refundedAt: {
      type: Date,
      default: Date.now,
    },
    refundedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { _id: false }
);

const paymentSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: [true, 'Booking reference is required'],
      index: true,
    },
    finder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Finder reference is required'],
      index: true,
    },
    amount: {
      type: Number,
      required: [true, 'Payment amount is required'],
      min: [0, 'Payment amount cannot be negative'],
    },
    currency: {
      type: String,
      default: 'INR',
      trim: true,
    },
    paymentStatus: {
      type: String,
      enum: {
        values: ['INITIATED', 'SUCCESS', 'FAILED', 'REFUNDED'],
        message: '{VALUE} is not a valid payment status',
      },
      default: 'INITIATED',
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: {
        values: ['UPI', 'CARD', 'NETBANKING'],
        message: '{VALUE} is not a valid payment method',
      },
      required: [true, 'Payment method is required'],
    },
    mockOrderId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    mockPaymentId: {
      type: String,
      default: null,
    },
    transactionId: {
      type: String,
      default: null,
    },
    idempotencyKey: {
      type: String,
      default: null,
      index: true,
    },
    failureReason: {
      type: String,
      default: null,
    },
    refundDetails: {
      type: refundDetailsSchema,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// CRITICAL CONSTRAINTS:
// 1. A booking cannot have multiple SUCCESS payments
paymentSchema.index(
  { booking: 1, paymentStatus: 1 },
  {
    unique: true,
    partialFilterExpression: { paymentStatus: 'SUCCESS' },
  }
);

// 2. Strict idempotency key uniqueness scoped per finder (only when idempotencyKey is a non-null string)
paymentSchema.index(
  { finder: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: 'string' } },
  }
);

paymentSchema.index({ finder: 1, createdAt: -1 });

const Payment = mongoose.model('Payment', paymentSchema);

export default Payment;

