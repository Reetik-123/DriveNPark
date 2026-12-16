import mongoose from 'mongoose';
import ParkingListing from '../models/ParkingListing.js';
import ProviderProfile from '../models/ProviderProfile.js';
import {
  validateRejectionInput,
  validateSuspensionInput,
  validateVerificationInput,
} from '../validators/admin.validator.js';

/**
 * @desc    Get all listings waiting for administrative review
 * @route   GET /api/admin/listings/pending
 * @access  Private (ADMIN role only)
 */
export const getPendingListings = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [listings, total] = await Promise.all([
      ParkingListing.find({ status: 'PENDING_REVIEW' })
        .populate('provider', 'name email')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      ParkingListing.countDocuments({ status: 'PENDING_REVIEW' }),
    ]);

    const providerUserIds = listings.map((l) => (l.provider?._id || l.provider)).filter(Boolean);
    const profiles = await ProviderProfile.find({ user: { $in: providerUserIds } }).lean();
    const profileMap = new Map(profiles.map((p) => [p.user.toString(), p]));

    const enrichedListings = listings.map((l) => {
      const uId = (l.provider?._id || l.provider)?.toString();
      return {
        ...l,
        providerProfile: profileMap.get(uId) || null,
      };
    });

    return res.status(200).json({
      success: true,
      listings: enrichedListings,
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
 * @desc    Get all listings with optional status, city, provider filters
 * @route   GET /api/admin/listings
 * @access  Private (ADMIN role only)
 */
export const getAllListings = async (req, res, next) => {
  try {
    const { status, city, providerId, page = 1, limit = 10 } = req.query;

    const query = {};
    if (status) {
      query.status = status;
    }
    if (city && typeof city === 'string' && city.trim().length > 0) {
      const escapedCity = city.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.city = new RegExp(`^${escapedCity}$`, 'i');
    }
    if (providerId && mongoose.Types.ObjectId.isValid(providerId)) {
      query.provider = providerId;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [listings, total] = await Promise.all([
      ParkingListing.find(query)
        .populate('provider', 'name email')
        .populate('reviewedBy', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      ParkingListing.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      listings,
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
 * @desc    Approve a pending or revised parking listing
 * @route   PATCH /api/admin/listings/:id/approve
 * @access  Private (ADMIN role only)
 */
export const approveListing = async (req, res, next) => {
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

    // Provider cannot approve their own listing even if they somehow held an admin role
    if (listing.provider.toString() === req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Conflict of interest: Providers cannot approve their own listings.',
      });
    }

    listing.status = 'APPROVED';
    listing.rejectionReason = '';
    listing.reviewedBy = req.user._id;
    listing.reviewedAt = new Date();

    await listing.save();

    return res.status(200).json({
      success: true,
      message: 'Listing approved successfully and is now publicly visible.',
      listing,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reject a parking listing with mandatory explanation
 * @route   PATCH /api/admin/listings/:id/reject
 * @access  Private (ADMIN role only)
 */
export const rejectListing = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid listing ID format.',
      });
    }

    const { isValid, errors } = validateRejectionInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const listing = await ParkingListing.findById(id);
    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Parking listing not found.',
      });
    }

    listing.status = 'REJECTED';
    listing.rejectionReason = req.body.rejectionReason.trim();
    listing.reviewedBy = req.user._id;
    listing.reviewedAt = new Date();

    await listing.save();

    return res.status(200).json({
      success: true,
      message: 'Listing rejected.',
      listing,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Suspend an active parking listing
 * @route   PATCH /api/admin/listings/:id/suspend
 * @access  Private (ADMIN role only)
 */
export const suspendListing = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid listing ID format.',
      });
    }

    const { isValid, errors } = validateSuspensionInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const listing = await ParkingListing.findById(id);
    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Parking listing not found.',
      });
    }

    listing.status = 'SUSPENDED';
    listing.rejectionReason = req.body.reason.trim();
    listing.reviewedBy = req.user._id;
    listing.reviewedAt = new Date();

    await listing.save();

    return res.status(200).json({
      success: true,
      message: 'Listing suspended and removed from public view.',
      listing,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Verify or reject a provider profile
 * @route   PATCH /api/admin/providers/:id/verification
 * @access  Private (ADMIN role only)
 */
export const verifyProviderProfile = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid provider profile ID format.',
      });
    }

    const { isValid, errors } = validateVerificationInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    let profile = await ProviderProfile.findById(id);
    if (!profile) {
      profile = await ProviderProfile.findOne({ user: id });
    }
    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Provider profile not found.',
      });
    }

    const { verificationStatus, verificationNote } = req.body;
    profile.verificationStatus = verificationStatus;
    if (verificationNote !== undefined) {
      profile.verificationNote = verificationNote.trim();
    }

    await profile.save();

    return res.status(200).json({
      success: true,
      message: `Provider profile status set to ${verificationStatus}.`,
      profile,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all provider profiles with optional status filter
 * @route   GET /api/admin/providers
 * @access  Private (ADMIN role only)
 */
export const getAdminProviderProfiles = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status && ['PENDING', 'VERIFIED', 'REJECTED'].includes(status)) {
      query.verificationStatus = status;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [profiles, total] = await Promise.all([
      ProviderProfile.find(query)
        .populate('user', 'name email createdAt')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limitNum),
      ProviderProfile.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      profiles,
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

export default {
  getPendingListings,
  getAllListings,
  approveListing,
  rejectListing,
  suspendListing,
  verifyProviderProfile,
  getAdminProviderProfiles,
};

