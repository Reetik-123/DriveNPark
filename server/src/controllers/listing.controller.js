import mongoose from 'mongoose';
import ParkingListing from '../models/ParkingListing.js';
import ProviderProfile from '../models/ProviderProfile.js';
import { checkAvailability } from '../services/booking.service.js';
import { validateAvailabilityQuery } from '../validators/booking.validator.js';
import { calculateHaversineDistance } from '../services/osmLocation.service.js';

/**
 * @desc    Public search and discovery of approved parking spots
 * @route   GET /api/listings
 * @access  Public (Finders, Guests, All Users)
 */
export const getPublicListings = async (req, res, next) => {
  try {
    const {
      city,
      parkingType,
      vehicleType,
      minHourlyRate,
      maxHourlyRate,
      longitude,
      latitude,
      maxDistance = 5000,
      page = 1,
      limit = 10,
    } = req.query;

    // CRITICAL REQUIREMENT: Only listings from VERIFIED providers can be exposed publicly
    const verifiedProfiles = await ProviderProfile.find({
      verificationStatus: 'VERIFIED',
    }).select('user');
    const verifiedUserIds = verifiedProfiles.map((p) => p.user);

    // CRITICAL SECURITY RULE: Every public query strictly enforces status: 'APPROVED'
    // and provider verification. Never allow client query parameters to override this filter.
    const query = {
      status: 'APPROVED',
      provider: { $in: verifiedUserIds },
    };

    // City filter (case-insensitive and whitespace-tolerant)
    if (city && typeof city === 'string' && city.trim().length > 0) {
      const escapedCity = city.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.city = new RegExp(`^${escapedCity}$`, 'i');
    }

    // State filter (optional)
    if (req.query.state && typeof req.query.state === 'string' && req.query.state.trim().length > 0) {
      const escapedState = req.query.state.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.state = new RegExp(`^${escapedState}$`, 'i');
    }

    // Parking Type filter
    if (parkingType && typeof parkingType === 'string') {
      query.parkingType = parkingType;
    }

    // Vehicle Type filter
    if (vehicleType && typeof vehicleType === 'string') {
      query.vehicleTypes = vehicleType.toUpperCase();
    }

    // Hourly Rate range filter
    if (minHourlyRate !== undefined || maxHourlyRate !== undefined) {
      query.hourlyRate = {};
      if (minHourlyRate !== undefined) {
        const minRate = parseFloat(minHourlyRate);
        if (!isNaN(minRate)) query.hourlyRate.$gte = minRate;
      }
      if (maxHourlyRate !== undefined) {
        const maxRate = parseFloat(maxHourlyRate);
        if (!isNaN(maxRate)) query.hourlyRate.$lte = maxRate;
      }
      if (Object.keys(query.hourlyRate).length === 0) {
        delete query.hourlyRate;
      }
    }

    // Geospatial search via 2dsphere $near
    if (longitude !== undefined && latitude !== undefined) {
      const lng = parseFloat(longitude);
      const lat = parseFloat(latitude);
      const dist = parseInt(maxDistance, 10) || 5000;

      if (!isNaN(lng) && !isNaN(lat) && lng >= -180 && lng <= 180 && lat >= -90 && lat <= 90) {
        query.location = {
          $near: {
            $geometry: {
              type: 'Point',
              coordinates: [lng, lat],
            },
            $maxDistance: dist,
          },
        };
      }
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    // MongoDB does not allow $near in countDocuments; convert to $geoWithin for counting
    const countQuery = { ...query };
    if (countQuery.location && countQuery.location.$near) {
      const geom = countQuery.location.$near.$geometry;
      const maxDist = countQuery.location.$near.$maxDistance || 5000;
      countQuery.location = {
        $geoWithin: {
          $centerSphere: [geom.coordinates, maxDist / 6378100],
        },
      };
    }

    // Execute query with provider basic details populated
    const [listings, total] = await Promise.all([
      ParkingListing.find(query)
        .populate('provider', 'name email')
        .skip(skip)
        .limit(limitNum),
      ParkingListing.countDocuments(countQuery),
    ]);

    let enrichedListings = listings;
    if (longitude !== undefined && latitude !== undefined) {
      const searchLng = parseFloat(longitude);
      const searchLat = parseFloat(latitude);
      if (!isNaN(searchLng) && !isNaN(searchLat)) {
        enrichedListings = listings.map((l) => {
          const obj = l.toObject ? l.toObject() : { ...l };
          if (obj.location && Array.isArray(obj.location.coordinates) && obj.location.coordinates.length === 2) {
            const [itemLng, itemLat] = obj.location.coordinates;
            const dist = calculateHaversineDistance(searchLat, searchLng, itemLat, itemLng);
            obj.distanceMeters = dist.distanceMeters;
            obj.distanceKm = dist.distanceKm;
          }
          return obj;
        });
      }
    }

    return res.status(200).json({
      success: true,
      count: enrichedListings.length,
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
 * @desc    Get single approved parking listing details
 * @route   GET /api/listings/:id
 * @access  Public
 */
export const getPublicListingById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid listing ID format.',
      });
    }

    // Strictly enforce status: 'APPROVED' to prevent public visibility of unapproved listings
    const listing = await ParkingListing.findOne({
      _id: id,
      status: 'APPROVED',
    }).populate('provider', 'name email');

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Parking spot listing not found or is currently not available.',
      });
    }

    // Provider must be VERIFIED
    const providerProfile = await ProviderProfile.findOne({
      user: listing.provider._id || listing.provider,
    });
    if (!providerProfile || providerProfile.verificationStatus !== 'VERIFIED') {
      return res.status(404).json({
        success: false,
        message: 'Parking spot listing not found or is currently not available.',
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
 * @desc    Get real-time spot availability for a listing during [startTime, endTime]
 * @route   GET /api/listings/:id/availability
 * @access  Public
 */
export const getListingAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid listing ID format.',
      });
    }

    const { isValid, errors } = validateAvailabilityQuery(req.query);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const { startTime, endTime } = req.query;
    const start = new Date(startTime);
    const end = new Date(endTime);

    // Verify listing exists and is APPROVED
    const listing = await ParkingListing.findOne({
      _id: id,
      status: 'APPROVED',
    });

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Parking listing not found or is not approved.',
      });
    }

    // Check provider verification
    const providerProfile = await ProviderProfile.findOne({
      user: listing.provider,
    });
    if (!providerProfile || providerProfile.verificationStatus !== 'VERIFIED') {
      return res.status(400).json({
        success: false,
        message: 'Parking listing provider is not verified.',
      });
    }

    // Calculate occupied and available spots from CONFIRMED bookings
    const { totalSpots, bookedSpots, availableSpots, isAvailable } =
      await checkAvailability(id, start, end, 1);

    return res.status(200).json({
      success: true,
      listingId: id,
      totalSpots,
      bookedSpots,
      availableSpots,
      isAvailable,
      startTime: start.toISOString(),
      endTime: end.toISOString(),
    });
  } catch (error) {
    next(error);
  }
};

export default {
  getPublicListings,
  getPublicListingById,
  getListingAvailability,
};
