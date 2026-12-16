import mongoose from 'mongoose';

export const COMPLAINT_TYPES = ['COMPLAINT', 'INCIDENT', 'DISPUTE'];

export const COMPLAINT_CATEGORIES = [
  'SPACE_UNAVAILABLE',
  'VEHICLE_DAMAGE',
  'UNAUTHORIZED_ACCESS',
  'MISLEADING_LISTING',
  'SAFETY_CONCERN',
  'PAYMENT_DISPUTE',
  'HOST_CONDUCT',
  'FINDER_CONDUCT',
  'OTHER',
];

export const COMPLAINT_STATUSES = [
  'OPEN',
  'UNDER_REVIEW',
  'WAITING_FOR_INFORMATION',
  'RESOLVED',
  'REJECTED',
  'CLOSED',
];

const evidenceSchema = new mongoose.Schema(
  {
    publicId: {
      type: String,
      required: true,
    },
    secureUrl: {
      type: String,
      required: true,
    },
    originalName: {
      type: String,
      default: 'evidence',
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
  },
  { _id: true }
);

const investigationNoteSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    note: {
      type: String,
      required: true,
      trim: true,
      maxlength: [1000, 'Investigation note cannot exceed 1000 characters'],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const complaintSchema = new mongoose.Schema(
  {
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reporter reference is required'],
      index: true,
    },
    reporterRole: {
      type: String,
      enum: ['FINDER', 'PROVIDER'],
      required: true,
    },
    type: {
      type: String,
      enum: COMPLAINT_TYPES,
      default: 'COMPLAINT',
      index: true,
    },
    category: {
      type: String,
      required: [true, 'Complaint category is required'],
      enum: {
        values: COMPLAINT_CATEGORIES,
        message: '{VALUE} is not a valid category',
      },
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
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
    evidence: {
      type: [evidenceSchema],
      default: [],
    },
    status: {
      type: String,
      enum: {
        values: COMPLAINT_STATUSES,
        message: '{VALUE} is not a valid complaint status',
      },
      default: 'OPEN',
      index: true,
    },
    resolutionNotes: {
      type: String,
      trim: true,
      default: '',
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    investigationNotes: {
      type: [investigationNoteSchema],
      default: [],
    },
    aiSummary: {
      type: new mongoose.Schema(
        {
          summarizedAt: {
            type: Date,
            default: Date.now,
          },
          summarizedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null,
          },
          briefSummary: {
            type: String,
            default: '',
          },
          keyEvents: {
            type: [String],
            default: [],
          },
          reportedConcerns: {
            type: [String],
            default: [],
          },
          investigationSummary: {
            type: String,
            default: '',
          },
          missingInformation: {
            type: [String],
            default: [],
          },
          suggestedQuestions: {
            type: [String],
            default: [],
          },
          safetyConcerns: {
            type: [String],
            default: [],
          },
          rawModel: {
            type: String,
            default: 'gemini-3.8-flash',
          },
        },
        { _id: false }
      ),
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

complaintSchema.index({ reporter: 1, createdAt: -1 });
complaintSchema.index({ status: 1, category: 1 });

const Complaint = mongoose.model('Complaint', complaintSchema);

export default Complaint;

