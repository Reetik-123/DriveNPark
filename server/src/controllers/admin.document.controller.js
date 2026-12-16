import mongoose from 'mongoose';
import ProviderDocument from '../models/ProviderDocument.js';
import cloudinaryService from '../services/cloudinary.service.js';

/**
 * @desc    List pending provider verification documents
 * @route   GET /api/admin/documents/pending
 * @access  Private (ADMIN role only)
 */
export const getPendingDocuments = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const query = { verificationStatus: 'PENDING' };

    const [documents, total] = await Promise.all([
      ProviderDocument.find(query)
        .populate('user', 'name email')
        .populate('provider', 'businessName phoneNumber verificationStatus')
        .sort({ uploadedAt: -1 })
        .skip(skip)
        .limit(limitNum),
      ProviderDocument.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      documents,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    List all provider verification documents with optional filters
 * @route   GET /api/admin/documents
 * @access  Private (ADMIN role only)
 */
export const getAllDocuments = async (req, res, next) => {
  try {
    const { status, documentType, providerId, page = 1, limit = 10 } = req.query;
    const query = {};

    if (status) query.verificationStatus = status;
    if (documentType) query.documentType = documentType;
    if (providerId && mongoose.Types.ObjectId.isValid(providerId)) {
      query.provider = providerId;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [documents, total] = await Promise.all([
      ProviderDocument.find(query)
        .populate('user', 'name email')
        .populate('provider', 'businessName phoneNumber verificationStatus')
        .populate('reviewedBy', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      ProviderDocument.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      documents,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single document metadata by ID
 * @route   GET /api/admin/documents/:id
 * @access  Private (ADMIN role only)
 */
export const getAdminDocumentById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid document ID format.',
      });
    }

    const document = await ProviderDocument.findById(id)
      .populate('user', 'name email')
      .populate('provider', 'businessName phoneNumber address verificationStatus')
      .populate('reviewedBy', 'name email')
      .populate('reviewHistory.reviewedBy', 'name email');

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Verification document not found.',
      });
    }

    return res.status(200).json({
      success: true,
      document,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Generate a short-lived signed access URL for an admin to view a private document
 * @route   GET /api/admin/documents/:id/access
 * @access  Private (ADMIN role only)
 */
export const getAdminDocumentAccessUrl = async (req, res, next) => {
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

    const expiresInSeconds = 300;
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
 * @desc    Approve a provider verification document
 *          NOTE: Does NOT automatically mark ProviderProfile as VERIFIED.
 * @route   PATCH /api/admin/documents/:id/approve
 * @access  Private (ADMIN role only)
 */
export const approveDocument = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid document ID format.',
      });
    }

    const doc = await ProviderDocument.findById(id);
    if (!doc) {
      return res.status(404).json({
        success: false,
        message: 'Verification document not found.',
      });
    }

    if (doc.user.toString() === req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Administrators cannot approve their own uploaded documents.',
      });
    }

    if (doc.verificationStatus !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: `Cannot approve document with status '${doc.verificationStatus}'. Only PENDING documents can be approved.`,
      });
    }

    const note = typeof req.body?.note === 'string' ? req.body.note.trim() : 'Document approved by admin';
    const reviewedAt = new Date();

    // Atomic update conditional on status remaining PENDING
    const updatedDoc = await ProviderDocument.findOneAndUpdate(
      { _id: id, verificationStatus: 'PENDING' },
      {
        $set: {
          verificationStatus: 'APPROVED',
          reviewedBy: req.user._id,
          reviewedAt,
          rejectionReason: '',
        },
        $push: {
          reviewHistory: {
            status: 'APPROVED',
            reviewedBy: req.user._id,
            reviewedAt,
            reason: note,
          },
        },
      },
      { new: true }
    );

    if (!updatedDoc) {
      return res.status(409).json({
        success: false,
        message: 'Document status changed concurrently. Please refresh and review again.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Document approved successfully. Provider profile verification remains a separate manual step.',
      document: updatedDoc,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reject a provider verification document with a reason
 * @route   PATCH /api/admin/documents/:id/reject
 * @access  Private (ADMIN role only)
 */
export const rejectDocument = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid document ID format.',
      });
    }

    const { reason } = req.body || {};
    if (!reason || typeof reason !== 'string' || reason.trim().length < 3) {
      return res.status(400).json({
        success: false,
        message: 'A valid rejection reason (at least 3 characters) is required.',
      });
    }

    const doc = await ProviderDocument.findById(id);
    if (!doc) {
      return res.status(404).json({
        success: false,
        message: 'Verification document not found.',
      });
    }

    if (doc.verificationStatus !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: `Cannot reject document with status '${doc.verificationStatus}'. Only PENDING documents can be rejected.`,
      });
    }

    const reviewedAt = new Date();

    // Atomic update conditional on status remaining PENDING
    const updatedDoc = await ProviderDocument.findOneAndUpdate(
      { _id: id, verificationStatus: 'PENDING' },
      {
        $set: {
          verificationStatus: 'REJECTED',
          reviewedBy: req.user._id,
          reviewedAt,
          rejectionReason: reason.trim(),
        },
        $push: {
          reviewHistory: {
            status: 'REJECTED',
            reviewedBy: req.user._id,
            reviewedAt,
            reason: reason.trim(),
          },
        },
      },
      { new: true }
    );

    if (!updatedDoc) {
      return res.status(409).json({
        success: false,
        message: 'Document status changed concurrently. Please refresh and review again.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Document rejected with reason.',
      document: updatedDoc,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Retrieve review history for a specific document
 * @route   GET /api/admin/documents/:id/history
 * @access  Private (ADMIN role only)
 */
export const getDocumentReviewHistory = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid document ID format.',
      });
    }

    const doc = await ProviderDocument.findById(id)
      .select('documentType verificationStatus originalFilename reviewHistory')
      .populate('reviewHistory.reviewedBy', 'name email');

    if (!doc) {
      return res.status(404).json({
        success: false,
        message: 'Verification document not found.',
      });
    }

    return res.status(200).json({
      success: true,
      documentId: doc._id,
      currentStatus: doc.verificationStatus,
      reviewHistory: doc.reviewHistory,
    });
  } catch (error) {
    next(error);
  }
};

export default {
  getPendingDocuments,
  getAllDocuments,
  getAdminDocumentById,
  getAdminDocumentAccessUrl,
  approveDocument,
  rejectDocument,
  getDocumentReviewHistory,
};

