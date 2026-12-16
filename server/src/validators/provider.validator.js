/**
 * Provider Profile and Listing Input Validators
 */

const VALID_PARKING_TYPES = [
  'PRIVATE_GARAGE',
  'DRIVEWAY',
  'COMMERCIAL_PARKING',
  'OPEN_PARKING',
  'COVERED_PARKING',
];

const VALID_VEHICLE_TYPES = ['CAR', 'BIKE', 'SUV', 'OTHER'];

export const validateProviderProfileInput = (data = {}) => {
  const errors = [];
  const { phoneNumber, address, businessName } = data;

  if (!phoneNumber || typeof phoneNumber !== 'string' || phoneNumber.trim().length < 7) {
    errors.push('Phone number is required and must be at least 7 characters long');
  }

  if (!address || typeof address !== 'string' || address.trim().length < 5) {
    errors.push('Address is required and must be at least 5 characters long');
  }

  if (businessName !== undefined && typeof businessName !== 'string') {
    errors.push('Business name must be a string');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const validateListingInput = (data = {}, isUpdate = false) => {
  const errors = [];
  const {
    title,
    description,
    parkingType,
    vehicleTypes,
    address,
    city,
    state,
    postalCode,
    location,
    totalSpots,
    availableSpots,
    hourlyRate,
    dailyRate,
  } = data;

  // Title
  if (!isUpdate || title !== undefined) {
    if (!title || typeof title !== 'string' || title.trim().length < 3 || title.trim().length > 100) {
      errors.push('Title is required and must be between 3 and 100 characters');
    }
  }

  // Description
  if (!isUpdate || description !== undefined) {
    if (!description || typeof description !== 'string' || description.trim().length < 10 || description.trim().length > 2000) {
      errors.push('Description is required and must be between 10 and 2000 characters');
    }
  }

  // Parking Type
  if (!isUpdate || parkingType !== undefined) {
    if (!parkingType || !VALID_PARKING_TYPES.includes(parkingType)) {
      errors.push(`Parking type must be one of: ${VALID_PARKING_TYPES.join(', ')}`);
    }
  }

  // Vehicle Types
  if (!isUpdate || vehicleTypes !== undefined) {
    if (!Array.isArray(vehicleTypes) || vehicleTypes.length === 0) {
      errors.push('At least one supported vehicle type is required');
    } else {
      const invalidTypes = vehicleTypes.filter((v) => !VALID_VEHICLE_TYPES.includes(v));
      if (invalidTypes.length > 0) {
        errors.push(`Invalid vehicle type(s): ${invalidTypes.join(', ')}. Valid: ${VALID_VEHICLE_TYPES.join(', ')}`);
      }
    }
  }

  // Address, City, State, Postal Code
  if (!isUpdate || address !== undefined) {
    if (!address || typeof address !== 'string' || address.trim().length === 0) {
      errors.push('Street address is required');
    }
  }

  if (!isUpdate || city !== undefined) {
    if (!city || typeof city !== 'string' || city.trim().length === 0) {
      errors.push('City is required');
    }
  }

  if (!isUpdate || state !== undefined) {
    if (!state || typeof state !== 'string' || state.trim().length === 0) {
      errors.push('State/province is required');
    }
  }

  if (!isUpdate || postalCode !== undefined) {
    if (!postalCode || typeof postalCode !== 'string' || postalCode.trim().length === 0) {
      errors.push('Postal/ZIP code is required');
    }
  }

  // Location Coordinates (GeoJSON Point: [longitude, latitude])
  if (!isUpdate || location !== undefined) {
    if (!location || !Array.isArray(location.coordinates) || location.coordinates.length !== 2) {
      errors.push('Location must be a GeoJSON object with coordinates: [longitude, latitude]');
    } else {
      const [lng, lat] = location.coordinates;
      if (typeof lng !== 'number' || typeof lat !== 'number' || isNaN(lng) || isNaN(lat)) {
        errors.push('Coordinates must be valid numbers: [longitude, latitude]');
      } else {
        if (lng < -180 || lng > 180) {
          errors.push('Longitude must be between -180 and 180 degrees');
        }
        if (lat < -90 || lat > 90) {
          errors.push('Latitude must be between -90 and 90 degrees');
        }
      }
    }
  }

  // Total Spots
  if (!isUpdate || totalSpots !== undefined) {
    if (typeof totalSpots !== 'number' || !Number.isInteger(totalSpots) || totalSpots < 1) {
      errors.push('Total spots must be an integer greater than or equal to 1');
    }
  }

  // Available Spots (optional): If provided, must be an integer >= 0.
  // When creating a listing without availableSpots, it automatically initializes to totalSpots.
  if (availableSpots !== undefined) {
    if (typeof availableSpots !== 'number' || !Number.isInteger(availableSpots) || availableSpots < 0) {
      errors.push('Available spots must be an integer greater than or equal to 0');
    }
  }

  if (totalSpots !== undefined && availableSpots !== undefined) {
    if (availableSpots > totalSpots) {
      errors.push('Available spots cannot exceed total spots');
    }
  }

  // Hourly Rate
  if (!isUpdate || hourlyRate !== undefined) {
    if (typeof hourlyRate !== 'number' || isNaN(hourlyRate) || hourlyRate < 0) {
      errors.push('Hourly rate is required and must be a non-negative number');
    }
  }

  // Daily Rate
  if (dailyRate !== undefined && dailyRate !== null) {
    if (typeof dailyRate !== 'number' || isNaN(dailyRate) || dailyRate < 0) {
      errors.push('Daily rate must be a non-negative number');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

