import mongoose from 'mongoose';

const providerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required for provider profile'],
      unique: true,
      index: true,
    },
    phoneNumber: {
      type: String,
      required: [true, 'Please provide a contact phone number'],
      trim: true,
    },
    businessName: {
      type: String,
      trim: true,
      default: '',
    },
    address: {
      type: String,
      required: [true, 'Please provide provider/business address'],
      trim: true,
    },
    verificationStatus: {
      type: String,
      enum: {
        values: ['PENDING', 'VERIFIED', 'REJECTED'],
        message: '{VALUE} is not a valid verification status',
      },
      default: 'PENDING',
      index: true,
    },
    verificationNote: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

const ProviderProfile = mongoose.model('ProviderProfile', providerProfileSchema);

export default ProviderProfile;

