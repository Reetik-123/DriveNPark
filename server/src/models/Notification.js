import mongoose from 'mongoose';

export const NOTIFICATION_TYPES = [
  'BOOKING_REQUESTED',
  'BOOKING_CONFIRMED',
  'BOOKING_REJECTED',
  'BOOKING_CANCELLED',
  'NEGOTIATION_OFFER',
  'NEGOTIATION_COUNTER',
  'NEGOTIATION_ACCEPTED',
  'NEGOTIATION_REJECTED',
  'NEGOTIATION_WITHDRAWN',
  'NEGOTIATION_EXPIRED',
  'SYSTEM',
  'REVIEW_RECEIVED',
  'COMPLAINT_SUBMITTED',
  'COMPLAINT_STATUS_UPDATED',
  'COMPLAINT_RESOLVED',
  'COMPLAINT_REJECTED',
  'APPEAL_SUBMITTED',
  'APPEAL_DECIDED',
  'ACCOUNT_SUSPENDED',
  'ACCOUNT_REINSTATED',
  'LISTING_SUSPENDED',
  'LISTING_REINSTATED',
];

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Notification recipient is required'],
      index: true,
    },
    type: {
      type: String,
      required: [true, 'Notification type is required'],
      enum: {
        values: NOTIFICATION_TYPES,
        message: '{VALUE} is not a valid notification type',
      },
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Notification title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    message: {
      type: String,
      required: [true, 'Notification message is required'],
      trim: true,
      maxlength: [1000, 'Message cannot exceed 1000 characters'],
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    relatedBooking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
      index: true,
    },
    relatedNegotiation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Negotiation',
      default: null,
      index: true,
    },
    relatedComplaint: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      default: null,
      index: true,
    },
    relatedAppeal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appeal',
      default: null,
      index: true,
    },
    relatedReview: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Review',
      default: null,
      index: true,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for fast recipient queries and unread counting
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;

