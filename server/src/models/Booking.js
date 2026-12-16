import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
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
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ParkingListing',
      required: [true, 'Parking listing reference is required'],
      index: true,
    },
    startTime: {
      type: Date,
      required: [true, 'Booking start time is required'],
    },
    endTime: {
      type: Date,
      required: [true, 'Booking end time is required'],
    },
    spotsRequested: {
      type: Number,
      required: [true, 'Number of requested spots is required'],
      min: [1, 'Must request at least 1 spot'],
      validate: {
        validator: Number.isInteger,
        message: 'Spots requested must be an integer',
      },
    },
    hourlyRateAtBooking: {
      type: Number,
      required: [true, 'Hourly rate at time of booking is required'],
      min: [0, 'Hourly rate cannot be negative'],
    },
    totalPrice: {
      type: Number,
      required: [true, 'Total price is required'],
      min: [0, 'Total price cannot be negative'],
    },
    currency: {
      type: String,
      default: 'INR',
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: ['REQUESTED', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED'],
        message: '{VALUE} is not a valid booking status',
      },
      default: 'REQUESTED',
      index: true,
    },
    providerResponse: {
      type: String,
      trim: true,
      default: '',
    },
    cancellationReason: {
      type: String,
      trim: true,
      default: '',
    },
    confirmedAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    negotiation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Negotiation',
      default: null,
      index: true,
    },
    isNegotiated: {
      type: Boolean,
      default: false,
    },
    originalListingHourlyRate: {
      type: Number,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual field to alias totalPrice as totalAmount for frontend compatibility
bookingSchema.virtual('totalAmount').get(function () {
  return this.totalPrice;
});

// Compound indexes for time-interval overlaps, finder history, and provider dashboards
bookingSchema.index({ listing: 1, status: 1, startTime: 1, endTime: 1 });
bookingSchema.index({ finder: 1, createdAt: -1 });
bookingSchema.index({ provider: 1, status: 1, createdAt: -1 });

// Schema-level validation constraint
bookingSchema.pre('validate', function (next) {
  if (this.startTime && this.endTime && this.startTime >= this.endTime) {
    this.invalidate('endTime', 'End time must be strictly after start time');
  }
  next();
});

const Booking = mongoose.model('Booking', bookingSchema);

export default Booking;

