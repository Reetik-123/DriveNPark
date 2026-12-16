import mongoose from 'mongoose';
import ProviderProfile from '../models/ProviderProfile.js';
import ParkingListing from '../models/ParkingListing.js';
import {
  validateProviderProfileInput,
  validateListingInput,
} from '../validators/provider.validator.js';

// ==============================================================
// 1. Provider Profile Handlers
// ==============================================================

/**
 * @desc    Create provider profile
 * @route   POST /api/provider/profile
 * @access  Private (PROVIDER role only)
 */
export const createProfile = async (req, res, next) => {
  try {
    const existingProfile = await ProviderProfile.findOne({ user: req.user._id });
    if (existingProfile) {
      return res.status(409).json({
        success: false,
        message: 'Provider profile already exists for this account.',
      });
    }

    const { isValid, errors } = validateProviderProfileInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const { phoneNumber, address, businessName } = req.body;

    const profile = new ProviderProfile({
      user: req.user._id,
      phoneNumber: phoneNumber.trim(),
      address: address.trim(),
      businessName: businessName ? businessName.trim() : '',
      verificationStatus: 'PENDING',
    });

    await profile.save();

    return res.status(201).json({
      success: true,
      message: 'Provider profile created successfully.',
      profile,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current provider's profile
 * @route   GET /api/provider/profile
 * @access  Private (PROVIDER role only)
 */
export const getProfile = async (req, res, next) => {
  try {
    const profile = await ProviderProfile.findOne({ user: req.user._id }).populate(
      'user',
      'name email role'
    );

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Provider profile not found. Please create your profile first.',
      });
    }

    return res.status(200).json({
      success: true,
      profile,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update current provider's profile
 * @route   PUT /api/provider/profile
 * @access  Private (PROVIDER role only)
 */
export const updateProfile = async (req, res, next) => {
  try {
    const profile = await ProviderProfile.findOne({ user: req.user._id });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Provider profile not found.',
      });
    }

    const { isValid, errors } = validateProviderProfileInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const { phoneNumber, address, businessName } = req.body;

    profile.phoneNumber = phoneNumber.trim();
    profile.address = address.trim();
    if (businessName !== undefined) {
      profile.businessName = businessName.trim();
    }

    await profile.save();

    return res.status(200).json({
      success: true,
      message: 'Provider profile updated successfully.',
      profile,
    });
  } catch (error) {
    next(error);
  }
};

// ==============================================================
// 2. Parking Listing Handlers
// ==============================================================

/**
 * @desc    Create a new parking listing
 * @route   POST /api/provider/listings
 * @access  Private (PROVIDER role only)
 */
export const createListing = async (req, res, next) => {
  try {
    const { isValid, errors } = validateListingInput(req.body, false);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const {
      title,
      description,
      parkingType,
      vehicleTypes,
      address,
      city,
      state,
      country,
      postalCode,
      location,
      totalSpots,
      availableSpots,
      facilities,
      hourlyRate,
      dailyRate,
      currency,
    } = req.body;

    const listing = new ParkingListing({
      provider: req.user._id,
      title: title.trim(),
      description: description.trim(),
      parkingType,
      vehicleTypes,
      address: address.trim(),
      city: city.trim().toLowerCase(),
      state: state.trim(),
      country: country ? country.trim() : 'India',
      postalCode: postalCode.trim(),
      location: {
        type: 'Point',
        coordinates: location.coordinates,
      },
      totalSpots,
      availableSpots: availableSpots !== undefined ? availableSpots : totalSpots,
      facilities: Array.isArray(facilities) ? facilities : [],
      hourlyRate,
      dailyRate: dailyRate || null,
      currency: currency || 'INR',
      status: 'DRAFT', // Always starts as DRAFT; cannot be set to APPROVED by provider
      rejectionReason: '',
      reviewedBy: null,
      reviewedAt: null,
    });

    await listing.save();

    return res.status(201).json({
      success: true,
      message: 'Parking listing created in DRAFT state.',
      listing,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Retrieve own listings with optional status filter and pagination
 * @route   GET /api/provider/listings
 * @access  Private (PROVIDER role only)
 */
export const getMyListings = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    const query = { provider: req.user._id };
    if (status) {
      query.status = status;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [listings, total] = await Promise.all([
      ParkingListing.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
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
 * @desc    Retrieve a single own listing by ID
 * @route   GET /api/provider/listings/:id
 * @access  Private (PROVIDER role only)
 */
export const getMyListingById = async (req, res, next) => {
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

    // Ownership verification
    if (listing.provider.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You do not own this parking listing.',
      });
    }

    return res.status(200).json({
      success: true,
      listing,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an existing own listing
 * @route   PUT /api/provider/listings/:id
 * @access  Private (PROVIDER role only)
 */
export const updateMyListing = async (req, res, next) => {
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

    // Ownership verification
    if (listing.provider.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You do not own this parking listing.',
      });
    }

    const { isValid, errors } = validateListingInput(req.body, true);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const {
      title,
      description,
      parkingType,
      vehicleTypes,
      address,
      city,
      state,
      country,
      postalCode,
      location,
      totalSpots,
      availableSpots,
      facilities,
      hourlyRate,
      dailyRate,
      currency,
    } = req.body;

    if (title !== undefined) listing.title = title.trim();
    if (description !== undefined) listing.description = description.trim();
    if (parkingType !== undefined) listing.parkingType = parkingType;
    if (vehicleTypes !== undefined) listing.vehicleTypes = vehicleTypes;
    if (address !== undefined) listing.address = address.trim();
    if (city !== undefined) listing.city = city.trim().toLowerCase();
    if (state !== undefined) listing.state = state.trim();
    if (country !== undefined) listing.country = country.trim();
    if (postalCode !== undefined) listing.postalCode = postalCode.trim();
    if (location !== undefined) {
      listing.location = {
        type: 'Point',
        coordinates: location.coordinates,
      };
    }
    if (totalSpots !== undefined) listing.totalSpots = totalSpots;
    if (availableSpots !== undefined) listing.availableSpots = availableSpots;
    if (facilities !== undefined) listing.facilities = facilities;
    if (hourlyRate !== undefined) listing.hourlyRate = hourlyRate;
    if (dailyRate !== undefined) listing.dailyRate = dailyRate;
    if (currency !== undefined) listing.currency = currency;

    // POLICY: Editing an approved or rejected listing returns it to DRAFT
    // so changes must be reviewed before public visibility.
    if (listing.status === 'APPROVED' || listing.status === 'REJECTED') {
      listing.status = 'DRAFT';
      listing.reviewedBy = null;
      listing.reviewedAt = null;
      listing.rejectionReason = '';
    }

    await listing.save();

    return res.status(200).json({
      success: true,
      message: 'Parking listing updated successfully.',
      listing,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete an own parking listing
 * @route   DELETE /api/provider/listings/:id
 * @access  Private (PROVIDER role only)
 */
export const deleteMyListing = async (req, res, next) => {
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

    // Ownership verification
    if (listing.provider.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You do not own this parking listing.',
      });
    }

    await ParkingListing.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: 'Parking listing deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Submit a draft listing for administrative review
 * @route   POST /api/provider/listings/:id/submit
 * @access  Private (PROVIDER role only)
 */
export const submitListingForReview = async (req, res, next) => {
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

    // Ownership verification
    if (listing.provider.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You do not own this parking listing.',
      });
    }

    if (listing.status === 'PENDING_REVIEW') {
      return res.status(400).json({
        success: false,
        message: 'Listing is already pending administrative review.',
      });
    }

    if (listing.status === 'APPROVED') {
      return res.status(400).json({
        success: false,
        message: 'Listing is already approved and publicly active.',
      });
    }

    listing.status = 'PENDING_REVIEW';
    listing.rejectionReason = '';
    await listing.save();

    return res.status(200).json({
      success: true,
      message: 'Listing successfully submitted for administrator review.',
      listing,
    });
  } catch (error) {
    next(error);
  }
};

export default {
  createProfile,
  getProfile,
  updateProfile,
  createListing,
  getMyListings,
  getMyListingById,
  updateMyListing,
  deleteMyListing,
  submitListingForReview,
};

