import mongoose from 'mongoose';

const negotiationHistorySchema = new mongoose.Schema(
  {
    actingUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      enum: ['FINDER', 'PROVIDER'],
      required: true,
    },
    action: {
      type: String,
      enum: ['OFFER', 'COUNTER', 'ACCEPT', 'REJECT', 'WITHDRAW'],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    message: {
      type: String,
      trim: true,
      default: '',
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const negotiationSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ParkingListing',
      required: [true, 'Parking listing reference is required'],
      index: true,
    },
    finder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Finder reference is required'],
      index: true,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Provider reference is required'],
      index: true,
    },
    originalHourlyRate: {
      type: Number,
      required: [true, 'Original listing hourly rate is required'],
      min: [0, 'Original hourly rate cannot be negative'],
    },
    proposedHourlyRate: {
      type: Number,
      required: [true, 'Proposed hourly rate is required'],
      min: [1, 'Proposed hourly rate must be at least 1'],
    },
    agreedHourlyRate: {
      type: Number,
      default: null,
      min: [0, 'Agreed hourly rate cannot be negative'],
    },
    currency: {
      type: String,
      default: 'INR',
      trim: true,
    },
    startTime: {
      type: Date,
      required: [true, 'Intended booking start time is required'],
    },
    endTime: {
      type: Date,
      required: [true, 'Intended booking end time is required'],
    },
    spotsRequested: {
      type: Number,
      default: 1,
      min: [1, 'Must request at least 1 spot'],
      validate: {
        validator: Number.isInteger,
        message: 'Spots requested must be an integer',
      },
    },
    status: {
      type: String,
      enum: {
        values: ['PENDING', 'COUNTERED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN', 'EXPIRED'],
        message: '{VALUE} is not a valid negotiation status',
      },
      default: 'PENDING',
      index: true,
    },
    expiresAt: {
      type: Date,
      required: [true, 'Offer expiry timestamp is required'],
      index: true,
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
      index: true,
    },
    history: {
      type: [negotiationHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for Finder history, Provider inbox, and active listing offers
negotiationSchema.index({ finder: 1, status: 1, createdAt: -1 });
negotiationSchema.index({ provider: 1, status: 1, createdAt: -1 });
negotiationSchema.index({ listing: 1, status: 1, createdAt: -1 });

// Helper: check if negotiation is expired
negotiationSchema.methods.isExpired = function () {
  return new Date() > this.expiresAt;
};

// Helper: check and mark as expired if active offer has passed expiry timestamp
negotiationSchema.methods.checkAndApplyExpiry = async function () {
  if (['PENDING', 'COUNTERED'].includes(this.status) && this.isExpired()) {
    this.status = 'EXPIRED';
    await this.save();
  }
  return this;
};

const Negotiation = mongoose.model('Negotiation', negotiationSchema);

export default Negotiation;

