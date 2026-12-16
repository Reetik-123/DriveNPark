import mongoose from 'mongoose';
import ParkingListing from '../models/ParkingListing.js';
import ProviderProfile from '../models/ProviderProfile.js';
import ProviderDocument from '../models/ProviderDocument.js';
import cloudinaryService from '../services/cloudinary.service.js';
import { LISTING_PHOTO_MAX_COUNT } from '../middleware/upload.middleware.js';

const VALID_DOCUMENT_TYPES = [
  'GOVERNMENT_ID',
  'ADDRESS_PROOF',
  'BUSINESS_REGISTRATION',
  'OTHER',
];

// ==============================================================
// 1. Parking Listing Photo Management (PROVIDER)
// ==============================================================

/**
 * @desc    Upload multiple photos to a provider's parking listing
 * @route   POST /api/provider/listings/:id/photos
 * @access  Private (PROVIDER role only)
 */
export const uploadListingPhotos = async (req, res, next) => {
  const uploadedAssets = [];

  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid listing ID format.',
      });
    }

    const listing = await ParkingListing.findById(id);
    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Parking listing not found.',
      });
    }

    if (listing.provider.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You do not own this parking listing.',
      });
    }

    if (listing.photos.length + req.files.length > LISTING_PHOTO_MAX_COUNT) {
      return res.status(400).json({
        success: false,
        message: `Maximum ${LISTING_PHOTO_MAX_COUNT} photos allowed per listing. You currently have ${listing.photos.length} photo(s).`,
      });
    }

    // Upload files to Cloudinary
    for (const file of req.files) {
      const uploaded = await cloudinaryService.uploadListingImage(file.buffer, {
        listingId: listing._id.toString(),
        originalFilename: file.safeOriginalName,
      });
      uploadedAssets.push(uploaded);
    }

    // Re-verify under atomic update that total photos does not exceed LISTING_PHOTO_MAX_COUNT
    const currentListing = await ParkingListing.findById(id);
    if (!currentListing) {
      throw new Error('Listing not found');
    }
    if (currentListing.photos.length + uploadedAssets.length > LISTING_PHOTO_MAX_COUNT) {
      const limitError = new Error(
        `Maximum ${LISTING_PHOTO_MAX_COUNT} photos allowed per listing. You currently have ${currentListing.photos.length} photo(s).`
      );
      limitError.statusCode = 400;
      throw limitError;
    }

    const hasPrimary = currentListing.photos.some((p) => p.isPrimary);

    const photosToInsert = uploadedAssets.map((asset, index) => ({
      publicId: asset.publicId,
      secureUrl: asset.secureUrl,
      url: asset.secureUrl,
      format: asset.format,
      resourceType: asset.resourceType,
      uploadedAt: new Date(),
      isPrimary: !hasPrimary && index === 0,
    }));

    const updatedListing = await ParkingListing.findOneAndUpdate(
      {
        _id: id,
        provider: req.user._id,
        $expr: { $lte: [{ $add: [{ $size: '$photos' }, uploadedAssets.length] }, LISTING_PHOTO_MAX_COUNT] },
      },
      {
        $push: { photos: { $each: photosToInsert } },
      },
      { new: true, runValidators: true }
    );

    if (!updatedListing) {
      const concurrencyError = new Error(
        `Maximum ${LISTING_PHOTO_MAX_COUNT} photos allowed per listing. Upload limit reached by concurrent operation.`
      );
      concurrencyError.statusCode = 400;
      throw concurrencyError;
    }

    return res.status(201).json({
      success: true,
      message: `${uploadedAssets.length} photo(s) uploaded successfully.`,
      photos: updatedListing.photos,
    });
  } catch (error) {
    // Cleanup any uploaded Cloudinary assets if DB save or subsequent upload fails
    for (const asset of uploadedAssets) {
      try {
        await cloudinaryService.deleteAsset(asset.publicId, {
          resourceType: asset.resourceType || 'image',
          type: 'upload',
        });
      } catch (cleanupErr) {
        console.error('Cloudinary cleanup failed for listing photo:', cleanupErr.message);
      }
    }
    next(error);
  }
};

/**
 * @desc    Delete a photo from a provider's parking listing
 * @route   DELETE /api/provider/listings/:id/photos/:photoId
 * @access  Private (PROVIDER role only)
 */
export const deleteListingPhoto = async (req, res, next) => {
  try {
    const { id, photoId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(photoId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid listing ID or photo ID format.',
      });
    }

    const listing = await ParkingListing.findById(id);
    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Parking listing not found.',
      });
    }

    if (listing.provider.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You do not own this parking listing.',
      });
    }

    const photoIndex = listing.photos.findIndex((p) => p._id.toString() === photoId);
    if (photoIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Photo not found on this listing.',
      });
    }

    const targetPhoto = listing.photos[photoIndex];
    const wasPrimary = targetPhoto.isPrimary;

    // Delete from Cloudinary first (or handle safely)
    await cloudinaryService.deleteAsset(targetPhoto.publicId, {
      resourceType: targetPhoto.resourceType || 'image',
      type: 'upload',
    });

    listing.photos.splice(photoIndex, 1);

    // If deleted photo was primary and other photos remain, promote the first remaining photo
    if (wasPrimary && listing.photos.length > 0) {
      listing.photos[0].isPrimary = true;
    }

    await listing.save();

    return res.status(200).json({
      success: true,
      message: 'Listing photo deleted successfully.',
      photos: listing.photos,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Set a specific photo as the primary/cover photo for a listing
 * @route   PATCH /api/provider/listings/:id/photos/:photoId/primary
 * @access  Private (PROVIDER role only)
 */
export const setPrimaryListingPhoto = async (req, res, next) => {
  try {
    const { id, photoId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(photoId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid listing ID or photo ID format.',
      });
    }

    const listing = await ParkingListing.findById(id);
    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Parking listing not found.',
      });
    }

    if (listing.provider.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You do not own this parking listing.',
      });
    }

    const targetPhoto = listing.photos.find((p) => p._id.toString() === photoId);
    if (!targetPhoto) {
      return res.status(404).json({
        success: false,
        message: 'Photo not found on this listing.',
      });
    }

    listing.photos.forEach((p) => {
      p.isPrimary = p._id.toString() === photoId;
    });

    await listing.save();

    return res.status(200).json({
      success: true,
      message: 'Primary cover photo updated successfully.',
      photos: listing.photos,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Replace an existing photo on a provider's parking listing
 * @route   PUT /api/provider/listings/:id/photos/:photoId
 * @access  Private (PROVIDER role only)
 */
export const replaceListingPhoto = async (req, res, next) => {
  let newlyUploaded = null;

  try {
    const { id, photoId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(photoId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid listing ID or photo ID format.',
      });
    }

    const listing = await ParkingListing.findById(id);
    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Parking listing not found.',
      });
    }

    if (listing.provider.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You do not own this parking listing.',
      });
    }

    const targetPhoto = listing.photos.find((p) => p._id.toString() === photoId);
    if (!targetPhoto) {
      return res.status(404).json({
        success: false,
        message: 'Photo not found on this listing.',
      });
    }

    const file = req.files?.[0];
    if (!file) {
      return res.status(400).json({
        success: false,
        message: 'Please attach a replacement image file.',
      });
    }

    const oldPublicId = targetPhoto.publicId;
    const oldResourceType = targetPhoto.resourceType || 'image';

    newlyUploaded = await cloudinaryService.uploadListingImage(file.buffer, {
      listingId: listing._id.toString(),
      originalFilename: file.safeOriginalName,
    });

    targetPhoto.publicId = newlyUploaded.publicId;
    targetPhoto.secureUrl = newlyUploaded.secureUrl;
    targetPhoto.url = newlyUploaded.secureUrl;
    targetPhoto.format = newlyUploaded.format;
    targetPhoto.resourceType = newlyUploaded.resourceType;
    targetPhoto.uploadedAt = new Date();

    await listing.save();

    // Only delete old Cloudinary asset after DB save succeeds
    try {
      await cloudinaryService.deleteAsset(oldPublicId, {
        resourceType: oldResourceType,
        type: 'upload',
      });
    } catch (cleanupErr) {
      console.error('Failed to delete previous listing photo from Cloudinary:', cleanupErr.message);
    }

    return res.status(200).json({
      success: true,
      message: 'Listing photo replaced successfully.',
      photos: listing.photos,
    });
  } catch (error) {
    if (newlyUploaded) {
      try {
        await cloudinaryService.deleteAsset(newlyUploaded.publicId, {
          resourceType: newlyUploaded.resourceType || 'image',
          type: 'upload',
        });
      } catch (cleanupErr) {
        console.error('Cloudinary rollback cleanup failed:', cleanupErr.message);
      }
    }
    next(error);
  }
};

// ==============================================================
// 2. Provider Verification Document Management (PROVIDER)
// ==============================================================

/**
 * @desc    Upload a private verification document for the authenticated provider
 * @route   POST /api/provider/documents
 * @access  Private (PROVIDER role only)
 */
export const uploadVerificationDocument = async (req, res, next) => {
  let uploadedAsset = null;

  try {
    const { documentType } = req.body;
    if (!documentType || !VALID_DOCUMENT_TYPES.includes(documentType)) {
      return res.status(400).json({
        success: false,
        message: `Invalid documentType. Must be one of: ${VALID_DOCUMENT_TYPES.join(', ')}`,
      });
    }

    const profile = await ProviderProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Provider profile not found. Please create your profile first.',
      });
    }

    // Lifecycle enforcement: prevent duplicate uploads if approved or pending
    const existingDoc = await ProviderDocument.findOne({
      provider: profile._id,
      documentType,
      verificationStatus: { $in: ['APPROVED', 'PENDING'] },
    });

    if (existingDoc) {
      if (existingDoc.verificationStatus === 'APPROVED') {
        return res.status(400).json({
          success: false,
          message: `A verified document for ${documentType} already exists. Re-upload is not permitted.`,
        });
      }
      if (existingDoc.verificationStatus === 'PENDING') {
        return res.status(409).json({
          success: false,
          message: `A document for ${documentType} is already pending review. Duplicate uploads are not permitted while under review.`,
        });
      }
    }

    uploadedAsset = await cloudinaryService.uploadPrivateDocument(req.file.buffer, {
      providerId: profile._id.toString(),
      mimeType: req.file.mimetype,
    });

    const doc = new ProviderDocument({
      provider: profile._id,
      user: req.user._id,
      documentType,
      cloudinaryPublicId: uploadedAsset.publicId,
      resourceType: uploadedAsset.resourceType,
      format: uploadedAsset.format,
      originalFilename: req.file.safeOriginalName,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      verificationStatus: 'PENDING',
      uploadedAt: new Date(),
      reviewHistory: [
        {
          status: 'PENDING',
          reviewedBy: null,
          reviewedAt: new Date(),
          reason: 'Initial document submission',
        },
      ],
    });

    await doc.save();

    // Strip cloudinaryPublicId from response object
    const safeDoc = doc.toObject();
    delete safeDoc.cloudinaryPublicId;

    return res.status(201).json({
      success: true,
      message: 'Verification document uploaded securely and pending admin review.',
      document: safeDoc,
    });
  } catch (error) {
    if (uploadedAsset) {
      try {
        await cloudinaryService.deleteAsset(uploadedAsset.publicId, {
          resourceType: uploadedAsset.resourceType || 'image',
          type: 'private',
        });
      } catch (cleanupErr) {
        console.error('Cloudinary cleanup failed for private document:', cleanupErr.message);
      }
    }
    next(error);
  }
};

/**
 * @desc    List verification documents belonging to the authenticated provider
 * @route   GET /api/provider/documents
 * @access  Private (PROVIDER role only)
 */
export const getMyDocuments = async (req, res, next) => {
  try {
    const documents = await ProviderDocument.find({ user: req.user._id }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: documents.length,
      documents,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Generate a short-lived signed access URL for the provider's own document
 * @route   GET /api/provider/documents/:id/access
 * @access  Private (PROVIDER role only)
 */
export const getMyDocumentAccessUrl = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid document ID format.',
      });
    }

    const doc = await ProviderDocument.findById(id).select('+cloudinaryPublicId');
    if (!doc) {
      return res.status(404).json({
        success: false,
        message: 'Verification document not found.',
      });
    }

    if (doc.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You do not own this verification document.',
      });
    }

    const expiresInSeconds = 300; // 5 minutes
    const signedUrl = cloudinaryService.generateSignedDocumentUrl(doc.cloudinaryPublicId, {
      resourceType: doc.resourceType,
      format: doc.format,
      expiresInSeconds,
    });

    return res.status(200).json({
      success: true,
      signedUrl,
      expiresInSeconds,
      document: {
        _id: doc._id,
        documentType: doc.documentType,
        originalFilename: doc.originalFilename,
        mimeType: doc.mimeType,
        verificationStatus: doc.verificationStatus,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Replace a rejected (or pending) verification document
 * @route   PUT /api/provider/documents/:id/replace
 * @access  Private (PROVIDER role only)
 */
export const replaceVerificationDocument = async (req, res, next) => {
  let newlyUploaded = null;

  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid document ID format.',
      });
    }

    const doc = await ProviderDocument.findById(id).select('+cloudinaryPublicId');
    if (!doc) {
      return res.status(404).json({
        success: false,
        message: 'Verification document not found.',
      });
    }

    if (doc.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You do not own this verification document.',
      });
    }

    if (doc.verificationStatus !== 'REJECTED') {
      return res.status(400).json({
        success: false,
        message: `Only rejected documents can be replaced. This document is currently '${doc.verificationStatus}'.`,
      });
    }

    const oldPublicId = doc.cloudinaryPublicId;
    const oldResourceType = doc.resourceType;

    // Upload replacement first before modifying DB or deleting old asset
    newlyUploaded = await cloudinaryService.uploadPrivateDocument(req.file.buffer, {
      providerId: doc.provider.toString(),
      mimeType: req.file.mimetype,
    });

    // Only replace if document is REJECTED (atomic conditional update)
    const updatedDoc = await ProviderDocument.findOneAndUpdate(
      { _id: id, user: req.user._id, verificationStatus: 'REJECTED' },
      {
        $set: {
          cloudinaryPublicId: newlyUploaded.publicId,
          resourceType: newlyUploaded.resourceType,
          format: newlyUploaded.format,
          originalFilename: req.file.safeOriginalName,
          mimeType: req.file.mimetype,
          fileSize: req.file.size,
          verificationStatus: 'PENDING',
          rejectionReason: '',
          reviewedBy: null,
          reviewedAt: null,
          uploadedAt: new Date(),
        },
        $push: {
          reviewHistory: {
            status: 'PENDING',
            reviewedBy: null,
            reviewedAt: new Date(),
            reason: 'Document replaced and resubmitted by provider',
          },
        },
      },
      { new: true }
    );

    if (!updatedDoc) {
      // Revert newly uploaded asset if document was approved concurrently or deleted
      try {
        await cloudinaryService.deleteAsset(newlyUploaded.publicId, {
          resourceType: newlyUploaded.resourceType || 'image',
          type: 'private',
        });
      } catch (cleanupErr) {
        console.error('Failed to clean up uploaded asset:', cleanupErr.message);
      }
      return res.status(409).json({
        success: false,
        message: 'Document could not be replaced. It may have been approved concurrently or removed.',
      });
    }

    // Only delete old Cloudinary private asset AFTER DB save succeeds
    try {
      await cloudinaryService.deleteAsset(oldPublicId, {
        resourceType: oldResourceType,
        type: 'private',
      });
    } catch (cleanupErr) {
      console.error('Failed to delete previous private document from Cloudinary:', cleanupErr.message);
    }

    const safeDoc = updatedDoc.toObject();
    delete safeDoc.cloudinaryPublicId;

    return res.status(200).json({
      success: true,
      message: 'Document replaced successfully and queued for admin review.',
      document: safeDoc,
    });
  } catch (error) {
    if (newlyUploaded) {
      try {
        await cloudinaryService.deleteAsset(newlyUploaded.publicId, {
          resourceType: newlyUploaded.resourceType || 'image',
          type: 'private',
        });
      } catch (cleanupErr) {
        console.error('Cloudinary rollback cleanup failed:', cleanupErr.message);
      }
    }
    next(error);
  }
};

export default {
  uploadListingPhotos,
  deleteListingPhoto,
  setPrimaryListingPhoto,
  replaceListingPhoto,
  uploadVerificationDocument,
  getMyDocuments,
  getMyDocumentAccessUrl,
  replaceVerificationDocument,
};

