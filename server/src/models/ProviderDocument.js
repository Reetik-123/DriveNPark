import mongoose from 'mongoose';

const reviewHistoryEntrySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      required: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: Date.now,
    },
    reason: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

const providerDocumentSchema = new mongoose.Schema(
  {
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProviderProfile',
      required: [true, 'Provider profile reference is required'],
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    documentType: {
      type: String,
      enum: {
        values: ['GOVERNMENT_ID', 'ADDRESS_PROOF', 'BUSINESS_REGISTRATION', 'OTHER'],
        message: '{VALUE} is not a valid document type',
      },
      required: [true, 'Document type is required'],
      index: true,
    },
    cloudinaryPublicId: {
      type: String,
      required: [true, 'Cloudinary asset identifier is required'],
      select: false, // Never leak raw internal publicId in standard queries unless explicitly selected
    },
    resourceType: {
      type: String,
      enum: ['image', 'raw'],
      default: 'image',
    },
    format: {
      type: String,
      default: 'pdf',
    },
    originalFilename: {
      type: String,
      required: true,
      trim: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    fileSize: {
      type: Number,
      required: true,
      min: 1,
    },
    verificationStatus: {
      type: String,
      enum: {
        values: ['PENDING', 'APPROVED', 'REJECTED'],
        message: '{VALUE} is not a valid document verification status',
      },
      default: 'PENDING',
      index: true,
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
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
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    reviewHistory: {
      type: [reviewHistoryEntrySchema],
      default: [],
    },
    aiAnalysis: {
      type: new mongoose.Schema(
        {
          analyzedAt: {
            type: Date,
            default: Date.now,
          },
          analyzedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null,
          },
          documentType: {
            type: String,
            default: '',
          },
          extractedInformation: {
            type: mongoose.Schema.Types.Mixed,
            default: {},
          },
          verificationObservations: {
            type: String,
            default: '',
          },
          potentialIssues: {
            type: [String],
            default: [],
          },
          confidence: {
            type: String,
            enum: ['HIGH', 'MEDIUM', 'LOW'],
            default: 'MEDIUM',
          },
          recommendation: {
            type: String,
            default: '',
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

providerDocumentSchema.index({ provider: 1, verificationStatus: 1 });
providerDocumentSchema.index({ user: 1, createdAt: -1 });

const ProviderDocument = mongoose.model('ProviderDocument', providerDocumentSchema);

export default ProviderDocument;

