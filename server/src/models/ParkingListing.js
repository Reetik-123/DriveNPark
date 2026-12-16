import mongoose from 'mongoose';

const listingPhotoSchema = new mongoose.Schema(
  {
    publicId: {
      type: String,
      required: true,
    },
    secureUrl: {
      type: String,
      required: true,
    },
    url: {
      type: String,
    },
    format: {
      type: String,
      default: 'jpg',
    },
    resourceType: {
      type: String,
      default: 'image',
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
    isPrimary: {
      type: Boolean,
      default: false,
    },
  },
  {
    _id: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

listingPhotoSchema.pre('validate', function (next) {
  if (this.secureUrl && !this.url) {
    this.url = this.secureUrl;
  }
  next();
});

const parkingListingSchema = new mongoose.Schema(
  {
    // Ownership
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Provider reference is required'],
      index: true,
    },

    // Basic Information
    title: {
      type: String,
      required: [true, 'Please provide a listing title'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Please provide a listing description'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    parkingType: {
      type: String,
      required: [true, 'Please select a parking type'],
      enum: {
        values: [
          'PRIVATE_GARAGE',
          'DRIVEWAY',
          'COMMERCIAL_PARKING',
          'OPEN_PARKING',
          'COVERED_PARKING',
        ],
        message: '{VALUE} is not a valid parking type',
      },
      index: true,
    },
    vehicleTypes: {
      type: [
        {
          type: String,
          enum: {
            values: ['CAR', 'BIKE', 'SUV', 'OTHER'],
            message: '{VALUE} is not a valid vehicle type',
          },
        },
      ],
      required: [true, 'At least one supported vehicle type must be specified'],
      validate: {
        validator: function (val) {
          return Array.isArray(val) && val.length > 0;
        },
        message: 'Please provide at least one supported vehicle type',
      },
    },

    // Location
    address: {
      type: String,
      required: [true, 'Please provide street address'],
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'Please specify city'],
      trim: true,
      lowercase: true,
      index: true,
    },
    state: {
      type: String,
      required: [true, 'Please specify state/province'],
      trim: true,
    },
    country: {
      type: String,
      required: [true, 'Please specify country'],
      trim: true,
      default: 'India',
    },
    postalCode: {
      type: String,
      required: [true, 'Please provide postal/ZIP code'],
      trim: true,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: [true, 'Geospatial coordinates [longitude, latitude] are required'],
        validate: {
          validator: function (coords) {
            if (!Array.isArray(coords) || coords.length !== 2) return false;
            const [lng, lat] = coords;
            return (
              typeof lng === 'number' &&
              typeof lat === 'number' &&
              lng >= -180 &&
              lng <= 180 &&
              lat >= -90 &&
              lat <= 90
            );
          },
          message:
            'Invalid coordinates. Longitude must be between -180 and 180; Latitude must be between -90 and 90.',
        },
      },
    },

    // Parking Details
    totalSpots: {
      type: Number,
      required: [true, 'Please specify total number of spots'],
      min: [1, 'Total spots must be at least 1'],
      validate: {
        validator: Number.isInteger,
        message: 'Total spots must be an integer',
      },
    },
    availableSpots: {
      type: Number,
      required: [true, 'Please specify available spots'],
      min: [0, 'Available spots cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Available spots must be an integer',
      },
    },
    facilities: {
      type: [String],
      default: [],
    },
    photos: {
      type: [listingPhotoSchema],
      default: [],
      validate: {
        validator: function (arr) {
          return Array.isArray(arr) && arr.length <= 8;
        },
        message: 'A parking listing cannot exceed 8 photos',
      },
    },

    // Pricing
    hourlyRate: {
      type: Number,
      required: [true, 'Please specify hourly rate'],
      min: [0, 'Hourly rate cannot be negative'],
    },
    dailyRate: {
      type: Number,
      min: [0, 'Daily rate cannot be negative'],
      default: null,
    },
    currency: {
      type: String,
      trim: true,
      default: 'INR',
    },

    // Moderation
    status: {
      type: String,
      enum: {
        values: ['DRAFT', 'PENDING_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED'],
        message: '{VALUE} is not a valid listing status',
      },
      default: 'DRAFT',
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    suspensionReason: {
      type: String,
      trim: true,
      default: null,
    },
    suspendedAt: {
      type: Date,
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
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Ensure availableSpots auto-initializes to totalSpots if omitted on creation
// and constraint: availableSpots cannot exceed totalSpots
parkingListingSchema.pre('validate', function (next) {
  if (this.availableSpots === undefined && this.totalSpots !== undefined) {
    this.availableSpots = this.totalSpots;
  }
  if (
    this.availableSpots !== undefined &&
    this.totalSpots !== undefined &&
    this.availableSpots > this.totalSpots
  ) {
    this.invalidate(
      'availableSpots',
      'Available spots cannot exceed total spots count'
    );
  }
  next();
});

// Indexes for Geospatial, Status, Filtering, and Performance
parkingListingSchema.index({ location: '2dsphere' });
parkingListingSchema.index({ status: 1, city: 1 });
parkingListingSchema.index({ provider: 1, status: 1 });
parkingListingSchema.index({ status: 1, hourlyRate: 1 });

const ParkingListing = mongoose.model('ParkingListing', parkingListingSchema);

export default ParkingListing;

