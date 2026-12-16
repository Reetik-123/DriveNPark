import mongoose from 'mongoose';

export const APPEAL_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'];

const appealSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    reason: {
      type: String,
      required: [true, 'Please explain why your suspension should be reconsidered'],
      trim: true,
      minlength: [10, 'Appeal explanation must be at least 10 characters'],
      maxlength: [2000, 'Appeal explanation cannot exceed 2000 characters'],
    },
    status: {
      type: String,
      enum: {
        values: APPEAL_STATUSES,
        message: '{VALUE} is not a valid appeal status',
      },
      default: 'PENDING',
      index: true,
    },
    adminDecision: {
      type: String,
      trim: true,
      default: null,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    reinstated: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

appealSchema.index({ user: 1, createdAt: -1 });
appealSchema.index({ status: 1, createdAt: -1 });

const Appeal = mongoose.model('Appeal', appealSchema);

export default Appeal;

