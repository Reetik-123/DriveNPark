import mongoose from 'mongoose';

export const MODERATION_ACTIONS = [
  'USER_SUSPENDED',
  'USER_REINSTATED',
  'LISTING_SUSPENDED',
  'LISTING_REINSTATED',
  'COMPLAINT_STATUS_UPDATED',
  'COMPLAINT_RESOLVED',
  'COMPLAINT_REJECTED',
  'INVESTIGATION_NOTE_ADDED',
  'APPEAL_APPROVED',
  'APPEAL_REJECTED',
];

const moderationAuditSchema = new mongoose.Schema(
  {
    moderator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Moderator user reference is required'],
      index: true,
    },
    actionType: {
      type: String,
      required: [true, 'Action type is required'],
      enum: {
        values: MODERATION_ACTIONS,
        message: '{VALUE} is not a valid moderation action',
      },
      index: true,
    },
    targetUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    targetListing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ParkingListing',
      default: null,
      index: true,
    },
    targetComplaint: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      default: null,
      index: true,
    },
    targetAppeal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appeal',
      default: null,
      index: true,
    },
    reason: {
      type: String,
      required: [true, 'Moderation action reason is required'],
      trim: true,
    },
    previousStatus: {
      type: String,
      default: null,
    },
    newStatus: {
      type: String,
      default: null,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // Immutable: createdAt only, no updatedAt
  }
);

moderationAuditSchema.index({ createdAt: -1 });
moderationAuditSchema.index({ moderator: 1, createdAt: -1 });
moderationAuditSchema.index({ actionType: 1, createdAt: -1 });

const ModerationAudit = mongoose.model('ModerationAudit', moderationAuditSchema);

export default ModerationAudit;

