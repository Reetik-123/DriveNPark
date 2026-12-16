import mongoose from 'mongoose';
import ParkingListing from '../models/ParkingListing.js';
import ProviderProfile from '../models/ProviderProfile.js';
import osmLocationService, { calculateHaversineDistance } from '../services/osmLocation.service.js';
import {
  validateCoordinates,
  validateRadius,
  validateAddress,
} from '../validators/location.validator.js';

/**
 * @desc    Geocode a human-readable address into geographic coordinates via Nominatim
 * @route   GET /api/location/geocode
 * @access  Public
 */
export const geocode = async (req, res, next) => {
  try {
    const { address } = req.query;

    const validation = validateAddress(address);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const geocoded = await osmLocationService.geocodeAddress(validation.address);

    return res.status(200).json({
      success: true,
      formattedAddress: geocoded.formattedAddress,
      location: geocoded.location,
      placeId: geocoded.placeId,
      addressComponents: geocoded.addressComponents || null,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Search address suggestions via Nominatim
 * @route   GET /api/location/search
 * @access  Public
 */
export const searchLocations = async (req, res, next) => {
  try {
    const { q, address, limit = 5 } = req.query;
    const queryText = q ?? address;

    const validation = validateAddress(queryText);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const suggestions = await osmLocationService.searchAddresses(validation.address, limit);

    return res.status(200).json({
      success: true,
      count: suggestions.length,
      suggestions,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reverse geocode latitude/longitude coordinates into a human-readable address
 * @route   GET /api/location/reverse
 * @access  Public
 */
export const reverseGeocode = async (req, res, next) => {
  try {
    const lat = req.query.latitude ?? req.query.lat;
    const lng = req.query.longitude ?? req.query.lng;

    const coordValidation = validateCoordinates(lat, lng);
    if (!coordValidation.valid) {
      return res.status(400).json({
        success: false,
        message: coordValidation.errors[0],
        errors: coordValidation.errors,
      });
    }

    const result = await osmLocationService.reverseGeocode(
      coordValidation.latitude,
      coordValidation.longitude
    );

    return res.status(200).json({
      success: true,
      formattedAddress: result.formattedAddress,
      location: result.location,
      placeId: result.placeId,
      addressComponents: result.addressComponents || null,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Find approved parking spaces nearby given coordinates with radius and sorting
 * @route   GET /api/location/nearby
 * @access  Public
 */
export const getNearbyParking = async (req, res, next) => {
  try {
    const {
      latitude,
      longitude,
      radius,
      city,
      parkingType,
      vehicleType,
      minHourlyRate,
      maxHourlyRate,
      page = 1,
      limit = 10,
    } = req.query;

    // Validate coordinates
    const coordValidation = validateCoordinates(latitude, longitude);
    if (!coordValidation.valid) {
      return res.status(400).json({
        success: false,
        message: coordValidation.errors[0],
        errors: coordValidation.errors,
      });
    }

    // Validate search radius
    const radiusValidation = validateRadius(radius);
    if (!radiusValidation.valid) {
      return res.status(400).json({
        success: false,
        message: radiusValidation.errors[0],
        errors: radiusValidation.errors,
      });
    }

    const { latitude: lat, longitude: lng } = coordValidation;
    const radiusMeters = radiusValidation.radiusMeters;

    // CRITICAL SECURITY RULE: Only listings from VERIFIED providers are exposed
    const verifiedProfiles = await ProviderProfile.find({
      verificationStatus: 'VERIFIED',
    }).select('user');
    const verifiedUserIds = verifiedProfiles.map((p) => p.user);

    // Filter strictly enforces status: 'APPROVED'
    const matchQuery = {
      status: 'APPROVED',
      provider: { $in: verifiedUserIds },
    };

    if (city && typeof city === 'string' && city.trim().length > 0) {
      const escapedCity = city.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      matchQuery.city = new RegExp(`^${escapedCity}$`, 'i');
    }

    if (parkingType && typeof parkingType === 'string' && parkingType.trim().length > 0) {
      matchQuery.parkingType = parkingType.trim();
    }

    if (vehicleType && typeof vehicleType === 'string' && vehicleType.trim().length > 0) {
      matchQuery.vehicleTypes = vehicleType.trim().toUpperCase();
    }

    if (minHourlyRate !== undefined || maxHourlyRate !== undefined) {
      matchQuery.hourlyRate = {};
      if (minHourlyRate !== undefined) {
        const minRate = parseFloat(minHourlyRate);
        if (!isNaN(minRate)) matchQuery.hourlyRate.$gte = minRate;
      }
      if (maxHourlyRate !== undefined) {
        const maxRate = parseFloat(maxHourlyRate);
        if (!isNaN(maxRate)) matchQuery.hourlyRate.$lte = maxRate;
      }
      if (Object.keys(matchQuery.hourlyRate).length === 0) {
        delete matchQuery.hourlyRate;
      }
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    // MongoDB 2dsphere $geoNear pipeline
    const pipeline = [
      {
        $geoNear: {
          near: {
            type: 'Point',
            coordinates: [lng, lat], // GeoJSON order: [longitude, latitude]
          },
          distanceField: 'distanceMeters',
          maxDistance: radiusMeters,
          spherical: true,
          query: matchQuery,
        },
      },
      {
        $facet: {
          metadata: [{ $count: 'total' }],
          listings: [
            { $skip: skip },
            { $limit: limitNum },
            {
              $lookup: {
                from: 'users',
                localField: 'provider',
                foreignField: '_id',
                as: 'providerInfo',
                pipeline: [{ $project: { name: 1, email: 1 } }],
              },
            },
            {
              $addFields: {
                provider: { $arrayElemAt: ['$providerInfo', 0] },
                distanceKm: {
                  $round: [{ $divide: ['$distanceMeters', 1000] }, 2],
                },
              },
            },
            {
              $project: {
                providerInfo: 0,
                rejectionReason: 0,
                reviewedBy: 0,
                reviewedAt: 0,
              },
            },
          ],
        },
      },
    ];

    const [aggregateResult] = await ParkingListing.aggregate(pipeline);

    const total = aggregateResult?.metadata[0]?.total || 0;
    const listings = aggregateResult?.listings || [];

    return res.status(200).json({
      success: true,
      count: listings.length,
      listings,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
      searchLocation: {
        latitude: lat,
        longitude: lng,
        radiusMeters,
        radiusKm: Math.round((radiusMeters / 1000) * 10) / 10,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Calculate distance between two coordinates (Straight-Line & optional Road distance)
 * @route   GET /api/location/distance
 * @access  Public
 */
export const getDistance = async (req, res, next) => {
  try {
    const { originLat, originLng, destLat, destLng, computeRoad = 'false' } = req.query;

    const originValidation = validateCoordinates(originLat, originLng);
    if (!originValidation.valid) {
      return res.status(400).json({
        success: false,
        message: `Origin: ${originValidation.errors[0]}`,
      });
    }

    const destValidation = validateCoordinates(destLat, destLng);
    if (!destValidation.valid) {
      return res.status(400).json({
        success: false,
        message: `Destination: ${destValidation.errors[0]}`,
      });
    }

    const straightLine = calculateHaversineDistance(
      originValidation.latitude,
      originValidation.longitude,
      destValidation.latitude,
      destValidation.longitude
    );

    let road = null;
    if (computeRoad === 'true' || computeRoad === true) {
      road = await osmLocationService.computeRoute({
        originLat: originValidation.latitude,
        originLng: originValidation.longitude,
        destLat: destValidation.latitude,
        destLng: destValidation.longitude,
      });
    }

    return res.status(200).json({
      success: true,
      origin: {
        latitude: originValidation.latitude,
        longitude: originValidation.longitude,
      },
      destination: {
        latitude: destValidation.latitude,
        longitude: destValidation.longitude,
      },
      straightLine,
      road,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get directions and road route between origin coordinates and destination or listing
 * @route   POST /api/location/directions
 * @access  Public
 */
export const getDirections = async (req, res, next) => {
  try {
    const {
      originLat,
      originLng,
      destLat,
      destLng,
      listingId,
      travelMode = 'DRIVE',
    } = req.body || req.query;

    const originValidation = validateCoordinates(originLat, originLng);
    if (!originValidation.valid) {
      return res.status(400).json({
        success: false,
        message: `Origin location: ${originValidation.errors[0]}`,
        errors: originValidation.errors,
      });
    }

    let targetLat;
    let targetLng;
    let listingDetails = null;

    if (listingId) {
      if (!mongoose.Types.ObjectId.isValid(listingId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid parking listing ID format.',
        });
      }

      // Check listing is APPROVED and provider is VERIFIED
      const listing = await ParkingListing.findOne({
        _id: listingId,
        status: 'APPROVED',
      }).populate('provider', 'name email');

      if (!listing) {
        return res.status(404).json({
          success: false,
          message: 'Parking listing not found or is currently unavailable.',
        });
      }

      const providerProfile = await ProviderProfile.findOne({
        user: listing.provider._id || listing.provider,
        verificationStatus: 'VERIFIED',
      });

      if (!providerProfile) {
        return res.status(400).json({
          success: false,
          message: 'This parking listing belongs to an unverified provider.',
        });
      }

      targetLng = listing.location.coordinates[0];
      targetLat = listing.location.coordinates[1];
      listingDetails = {
        id: listing._id,
        title: listing.title,
        address: listing.address,
        city: listing.city,
        hourlyRate: listing.hourlyRate,
      };
    } else {
      const destValidation = validateCoordinates(destLat, destLng);
      if (!destValidation.valid) {
        return res.status(400).json({
          success: false,
          message: `Destination location: ${destValidation.errors[0]}`,
          errors: destValidation.errors,
        });
      }
      targetLat = destValidation.latitude;
      targetLng = destValidation.longitude;
    }

    // 1. Calculate straight-line distance (always reliable via Haversine)
    const straightLine = calculateHaversineDistance(
      originValidation.latitude,
      originValidation.longitude,
      targetLat,
      targetLng
    );

    // 2. Calculate road route and distance via OSRM
    let road = null;
    let routingError = null;

    try {
      road = await osmLocationService.computeRoute({
        originLat: originValidation.latitude,
        originLng: originValidation.longitude,
        destLat: targetLat,
        destLng: targetLng,
        travelMode,
      });
    } catch (err) {
      routingError = err.message;
      // If service is completely unconfigured or not found, bubble error appropriately
      if (err.statusCode === 503) {
        return res.status(503).json({
          success: false,
          message: err.message,
          straightLine,
        });
      }
    }

    return res.status(200).json({
      success: true,
      origin: {
        latitude: originValidation.latitude,
        longitude: originValidation.longitude,
      },
      destination: {
        latitude: targetLat,
        longitude: targetLng,
      },
      straightLine,
      road,
      routingError: road ? null : routingError,
      listing: listingDetails,
    });
  } catch (error) {
    next(error);
  }
};

