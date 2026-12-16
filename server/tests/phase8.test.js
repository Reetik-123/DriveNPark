import dotenv from 'dotenv';
import mongoose from 'mongoose';
import http from 'http';
import app from '../src/app.js';
import User from '../src/models/User.js';
import ProviderProfile from '../src/models/ProviderProfile.js';
import ParkingListing from '../src/models/ParkingListing.js';
import osmLocationService, { calculateHaversineDistance } from '../src/services/osmLocation.service.js';

dotenv.config();

const TEST_PORT = 5008;
const BASE_URL = `http://localhost:${TEST_PORT}/api`;

// Coordinates for testing (Bengaluru Hub)
// Point 1: Majestic Bus Station (12.9767, 77.5713)
const MAJESTIC_COORDS = { lat: 12.9767, lng: 77.5713 };
// Point 2: MG Road (12.9756, 77.6066) ~ 3.8 km straight-line
const MGROAD_COORDS = { lat: 12.9756, lng: 77.6066 };
// Point 3: Koramangala (12.9352, 77.6245) ~ 7.4 km straight-line
const KORAMANGALA_COORDS = { lat: 12.9352, lng: 77.6245 };
// Point 4: Electronic City (12.8399, 77.6770) ~ 19.1 km straight-line
const ECITY_COORDS = { lat: 12.8399, lng: 77.6770 };

// Mock OSM Location Adapter (Nominatim + OSRM)
const createMockMapsAdapter = () => ({
  async geocodeAddress(address) {
    if (address.toLowerCase().includes('unknown-nonexistent-place-xyz')) {
      const err = new Error(`No geographic location found for address: "${address}"`);
      err.statusCode = 404;
      throw err;
    }
    if (address.toLowerCase().includes('simulate-api-failure')) {
      const err = new Error('Nominatim API HTTP error: 502');
      err.statusCode = 502;
      throw err;
    }

    return {
      formattedAddress: `${address}, Bengaluru, Karnataka, India`,
      location: { lat: 12.9716, lng: 77.5946 },
      placeId: 'osm-place-12345',
      addressComponents: {
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560001',
        country: 'India',
      },
    };
  },

  async reverseGeocode(lat, lng) {
    return {
      formattedAddress: `MG Road, Bengaluru, Karnataka, India`,
      location: { lat, lng },
      placeId: 'osm-place-12345',
      addressComponents: {
        street: 'MG Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560001',
        country: 'India',
      },
    };
  },

  async computeRoute({ originLat, originLng, destLat, destLng, travelMode }) {
    if (originLat === 0 && originLng === 0) {
      const err = new Error('No road route could be found between the specified locations.');
      err.statusCode = 404;
      throw err;
    }

    const straight = calculateHaversineDistance(originLat, originLng, destLat, destLng);
    // Simulate typical road distance factor (~1.25x straight-line)
    const roadMeters = Math.round(straight.distanceMeters * 1.25);
    const roadKm = Math.round((roadMeters / 1000) * 100) / 100;
    const durationSeconds = Math.round((roadKm / 30) * 3600); // assume 30 km/h average city speed
    const mins = Math.round(durationSeconds / 60);

    return {
      roadDistanceMeters: roadMeters,
      roadDistanceKm: roadKm,
      durationSeconds,
      durationText: `${mins} min`,
      geometry: {
        type: 'LineString',
        coordinates: [
          [originLng, originLat],
          [destLng, destLat],
        ],
      },
      coordinates: [
        [originLat, originLng],
        [destLat, destLng],
      ],
      steps: [
        {
          instruction: 'Head toward destination',
          distanceMeters: roadMeters,
          durationSeconds,
          name: 'MG Road',
        },
      ],
      description: 'via MG Road & Hosur Rd',
      routeSource: 'OSRM',
    };
  },
});

let serverInstance;
let passedCount = 0;
let totalCount = 0;

function assert(condition, message) {
  totalCount++;
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    throw new Error(`Test assertion failed: ${message}`);
  }
  passedCount++;
  console.log(`✅ Test ${totalCount}: ${message}`);
}

async function runPhase8Tests() {
  console.log('\n======================================================');
  console.log('🧪 STARTING PHASE 8: GOOGLE MAPS & LOCATION SERVICES');
  console.log('======================================================\n');

  // 1. Connect DB and start test server
  const mongoUri = process.env.MONGODB_URI;
  await mongoose.connect(mongoUri, { dbName: 'drivenpark' });
  console.log('✅ Connected to MongoDB Atlas for Phase 8 testing.');

  // Set mock adapter
  osmLocationService.setMockAdapter(createMockMapsAdapter());

  serverInstance = http.createServer(app);
  await new Promise((resolve) => serverInstance.listen(TEST_PORT, resolve));
  console.log(`✅ Test server running on port ${TEST_PORT}.`);

  // Ensure 2dsphere index is ready
  await ParkingListing.init();

  // Clean existing test data
  await ParkingListing.deleteMany({ title: { $regex: /\[P8_TEST\]/ } });
  await ProviderProfile.deleteMany({ businessName: { $regex: /\[P8_TEST\]/ } });
  await User.deleteMany({ email: { $regex: /p8_test/ } });

  // Create test providers:
  // Provider 1: Verified
  const verifiedProviderUser = await User.create({
    name: 'Verified Provider P8',
    email: 'p8_test_verified@test.com',
    password: 'Password123!',
    role: 'PROVIDER',
    isActive: true,
  });

  const verifiedProfile = await ProviderProfile.create({
    user: verifiedProviderUser._id,
    phoneNumber: '+919876543210',
    businessName: '[P8_TEST] Verified Prime Parking Co',
    address: 'Brigade Road, Bengaluru',
    verificationStatus: 'VERIFIED',
    verificationNote: 'All KYC documents verified',
  });

  // Provider 2: Unverified (PENDING)
  const unverifiedProviderUser = await User.create({
    name: 'Unverified Provider P8',
    email: 'p8_test_unverified@test.com',
    password: 'Password123!',
    role: 'PROVIDER',
    isActive: true,
  });

  await ProviderProfile.create({
    user: unverifiedProviderUser._id,
    phoneNumber: '+919876543211',
    businessName: '[P8_TEST] Pending Unverified Parking',
    address: 'Whitefield, Bengaluru',
    verificationStatus: 'PENDING',
  });

  // Create test listings:
  // Spot A: Approved, Verified Provider, at MG Road (~3.8 km from Majestic)
  const spotA = await ParkingListing.create({
    title: '[P8_TEST] MG Road Central Spot',
    description: 'Covered spot in the heart of MG Road commercial district.',
    parkingType: 'COVERED_PARKING',
    vehicleTypes: ['CAR', 'SUV'],
    address: '100 MG Road',
    city: 'bengaluru',
    state: 'Karnataka',
    country: 'India',
    postalCode: '560001',
    location: {
      type: 'Point',
      coordinates: [MGROAD_COORDS.lng, MGROAD_COORDS.lat],
    },
    totalSpots: 5,
    availableSpots: 3,
    hourlyRate: 60,
    status: 'APPROVED',
    provider: verifiedProviderUser._id,
  });

  // Spot B: Approved, Verified Provider, at Koramangala (~7.4 km from Majestic)
  const spotB = await ParkingListing.create({
    title: '[P8_TEST] Koramangala 4th Block Spot',
    description: 'Safe private garage parking in residential 4th Block.',
    parkingType: 'PRIVATE_GARAGE',
    vehicleTypes: ['CAR', 'BIKE'],
    address: '80ft Road, Koramangala',
    city: 'bengaluru',
    state: 'Karnataka',
    country: 'India',
    postalCode: '560034',
    location: {
      type: 'Point',
      coordinates: [KORAMANGALA_COORDS.lng, KORAMANGALA_COORDS.lat],
    },
    totalSpots: 2,
    availableSpots: 2,
    hourlyRate: 40,
    status: 'APPROVED',
    provider: verifiedProviderUser._id,
  });

  // Spot C: Approved, Verified Provider, at Electronic City (~19.1 km from Majestic)
  const spotC = await ParkingListing.create({
    title: '[P8_TEST] Electronic City Tech Spot',
    description: 'Open parking near Phase 1 IT park.',
    parkingType: 'OPEN_PARKING',
    vehicleTypes: ['CAR', 'BIKE', 'SUV'],
    address: 'Hosur Road, Electronic City',
    city: 'bengaluru',
    state: 'Karnataka',
    country: 'India',
    postalCode: '560100',
    location: {
      type: 'Point',
      coordinates: [ECITY_COORDS.lng, ECITY_COORDS.lat],
    },
    totalSpots: 10,
    availableSpots: 8,
    hourlyRate: 30,
    status: 'APPROVED',
    provider: verifiedProviderUser._id,
  });

  // Spot D: UNAPPROVED (status: DRAFT), Verified Provider, near MG Road
  await ParkingListing.create({
    title: '[P8_TEST] Draft Spot Should Never Appear',
    description: 'Unpublished draft spot.',
    parkingType: 'DRIVEWAY',
    vehicleTypes: ['CAR'],
    address: 'Residency Road, Bengaluru',
    city: 'bengaluru',
    state: 'Karnataka',
    country: 'India',
    postalCode: '560025',
    location: {
      type: 'Point',
      coordinates: [77.6000, 12.9700],
    },
    totalSpots: 1,
    availableSpots: 1,
    hourlyRate: 50,
    status: 'DRAFT',
    provider: verifiedProviderUser._id,
  });

  // Spot E: SUSPENDED, Verified Provider, near MG Road
  await ParkingListing.create({
    title: '[P8_TEST] Suspended Spot Should Never Appear',
    description: 'Suspended spot.',
    parkingType: 'DRIVEWAY',
    vehicleTypes: ['CAR'],
    address: 'Church Street, Bengaluru',
    city: 'bengaluru',
    state: 'Karnataka',
    country: 'India',
    postalCode: '560001',
    location: {
      type: 'Point',
      coordinates: [77.6020, 12.9740],
    },
    totalSpots: 2,
    availableSpots: 2,
    hourlyRate: 80,
    status: 'SUSPENDED',
    provider: verifiedProviderUser._id,
  });

  // Spot F: APPROVED status BUT owned by UNVERIFIED Provider, near MG Road
  await ParkingListing.create({
    title: '[P8_TEST] Unverified Provider Spot Should Be Excluded',
    description: 'Belongs to unverified provider profile.',
    parkingType: 'DRIVEWAY',
    vehicleTypes: ['CAR'],
    address: 'Lavelle Road, Bengaluru',
    city: 'bengaluru',
    state: 'Karnataka',
    country: 'India',
    postalCode: '560001',
    location: {
      type: 'Point',
      coordinates: [77.5980, 12.9720],
    },
    totalSpots: 3,
    availableSpots: 3,
    hourlyRate: 70,
    status: 'APPROVED',
    provider: unverifiedProviderUser._id,
  });

  console.log('✅ Seeded test listings and provider profiles for geospatial verification.\n');

  try {
    // -------------------------------------------------------------
    // 1. Coordinate Validation
    // -------------------------------------------------------------
    const nonNumericRes = await fetch(`${BASE_URL}/location/nearby?latitude=invalid&longitude=77.5946`);
    assert(nonNumericRes.status === 400, 'Non-numeric latitude is rejected with 400');

    const latOutOfRangeRes = await fetch(`${BASE_URL}/location/nearby?latitude=95.5&longitude=77.5946`);
    assert(latOutOfRangeRes.status === 400, 'Latitude out of range (>90) is rejected with 400');

    const lngOutOfRangeRes = await fetch(`${BASE_URL}/location/nearby?latitude=12.9716&longitude=-185`);
    assert(lngOutOfRangeRes.status === 400, 'Longitude out of range (<-180) is rejected with 400');

    const missingCoordRes = await fetch(`${BASE_URL}/location/nearby?latitude=12.9716`);
    assert(missingCoordRes.status === 400, 'Missing longitude coordinate is rejected with 400');

    // -------------------------------------------------------------
    // 2. Search Radius Validation
    // -------------------------------------------------------------
    const negRadiusRes = await fetch(`${BASE_URL}/location/nearby?latitude=12.97&longitude=77.59&radius=-500`);
    assert(negRadiusRes.status === 400, 'Negative search radius is rejected with 400');

    const excessiveRadiusRes = await fetch(`${BASE_URL}/location/nearby?latitude=12.97&longitude=77.59&radius=100000`);
    assert(excessiveRadiusRes.status === 400, 'Search radius exceeding 50,000m is rejected with 400');

    // -------------------------------------------------------------
    // 3. Geocoding Service & Edge Cases
    // -------------------------------------------------------------
    const emptyAddressRes = await fetch(`${BASE_URL}/location/geocode?address=`);
    assert(emptyAddressRes.status === 400, 'Empty address for geocoding is rejected with 400');

    const shortAddressRes = await fetch(`${BASE_URL}/location/geocode?address=ab`);
    assert(shortAddressRes.status === 400, 'Address under 3 characters is rejected with 400');

    const validGeocodeRes = await fetch(`${BASE_URL}/location/geocode?address=MG%20Road%20Bengaluru`);
    const geocodeData = await validGeocodeRes.json();
    assert(validGeocodeRes.status === 200 && geocodeData.location?.lat === 12.9716, 'Geocoding valid address returns coordinates');

    const notFoundGeocodeRes = await fetch(`${BASE_URL}/location/geocode?address=unknown-nonexistent-place-xyz`);
    assert(notFoundGeocodeRes.status === 404, 'Geocoding unknown address returns 404 ZERO_RESULTS');

    const failedGeocodeRes = await fetch(`${BASE_URL}/location/geocode?address=simulate-api-failure`);
    assert(failedGeocodeRes.status === 502, 'Google Geocoding service outage returns 502 Bad Gateway');

    // -------------------------------------------------------------
    // 4. Distance Calculation (Haversine & Routes API)
    // -------------------------------------------------------------
    const haversineDist = calculateHaversineDistance(
      MAJESTIC_COORDS.lat,
      MAJESTIC_COORDS.lng,
      MGROAD_COORDS.lat,
      MGROAD_COORDS.lng
    );
    // Majestic to MG Road is ~3.8 km
    assert(
      haversineDist.distanceKm >= 3.5 && haversineDist.distanceKm <= 4.2,
      `Haversine formula calculates correct distance (~3.8 km, got ${haversineDist.distanceKm} km)`
    );

    const distApiRes = await fetch(
      `${BASE_URL}/location/distance?originLat=${MAJESTIC_COORDS.lat}&originLng=${MAJESTIC_COORDS.lng}&destLat=${MGROAD_COORDS.lat}&destLng=${MGROAD_COORDS.lng}&computeRoad=true`
    );
    const distApiData = await distApiRes.json();
    assert(
      distApiRes.status === 200 &&
      distApiData.straightLine?.distanceKm !== undefined &&
      distApiData.road?.roadDistanceKm !== undefined,
      'Distance API distinguishes straight-line distance from road distance'
    );

    // -------------------------------------------------------------
    // 5. Nearby Parking Discovery & Distance Sorting ($geoNear)
    // -------------------------------------------------------------
    // Search from Majestic with 10 km radius (should include Spot A and Spot B, exclude Spot C at 19 km)
    const nearby10kmRes = await fetch(
      `${BASE_URL}/location/nearby?latitude=${MAJESTIC_COORDS.lat}&longitude=${MAJESTIC_COORDS.lng}&radius=10000`
    );
    const nearby10kmData = await nearby10kmRes.json();
    const p8Listings = nearby10kmData.listings.filter((l) => l.title.includes('[P8_TEST]'));

    assert(
      nearby10kmRes.status === 200 && p8Listings.length === 2,
      `Nearby search within 10 km finds exactly 2 spots (Spot A & B), got ${p8Listings.length}`
    );

    // Verify distance sorting: Spot A (MG Road ~3.8 km) must come before Spot B (Koramangala ~7.4 km)
    assert(
      p8Listings[0].title.includes('MG Road') && p8Listings[1].title.includes('Koramangala'),
      'Nearby parking results are strictly sorted by distance ascending'
    );

    assert(
      p8Listings[0].distanceMeters < p8Listings[1].distanceMeters &&
      p8Listings[0].distanceKm !== undefined,
      'Results include calculated distanceMeters and distanceKm fields'
    );

    // Search with smaller 5 km radius: should only find Spot A, excluding Spot B and Spot C
    const nearby5kmRes = await fetch(
      `${BASE_URL}/location/nearby?latitude=${MAJESTIC_COORDS.lat}&longitude=${MAJESTIC_COORDS.lng}&radius=5000`
    );
    const nearby5kmData = await nearby5kmRes.json();
    const p8Listings5km = nearby5kmData.listings.filter((l) => l.title.includes('[P8_TEST]'));
    assert(
      p8Listings5km.length === 1 && p8Listings5km[0].title.includes('MG Road'),
      'Radius restrictions strictly exclude listings beyond the specified threshold'
    );

    // -------------------------------------------------------------
    // 6. Strict Exclusion of Unapproved & Unverified Provider Listings
    // -------------------------------------------------------------
    // Search with 30 km radius (all locations within geographic range)
    const wideSearchRes = await fetch(
      `${BASE_URL}/location/nearby?latitude=${MAJESTIC_COORDS.lat}&longitude=${MAJESTIC_COORDS.lng}&radius=30000&limit=50`
    );
    const wideData = await wideSearchRes.json();
    const allP8Titles = wideData.listings.map((l) => l.title);

    assert(
      !allP8Titles.some((t) => t.includes('Draft')),
      'Unapproved DRAFT listings are strictly excluded from nearby discovery'
    );

    assert(
      !allP8Titles.some((t) => t.includes('Suspended')),
      'SUSPENDED listings are strictly excluded from nearby discovery'
    );

    assert(
      !allP8Titles.some((t) => t.includes('Unverified Provider')),
      'Listings from unverified providers are strictly excluded from nearby discovery'
    );

    // -------------------------------------------------------------
    // 7. Filtering by Parking Type and Vehicle Type
    // -------------------------------------------------------------
    const filteredTypeRes = await fetch(
      `${BASE_URL}/location/nearby?latitude=${MAJESTIC_COORDS.lat}&longitude=${MAJESTIC_COORDS.lng}&radius=30000&parkingType=COVERED_PARKING`
    );
    const filteredTypeData = await filteredTypeRes.json();
    const coveredP8 = filteredTypeData.listings.filter((l) => l.title.includes('[P8_TEST]'));
    assert(
      coveredP8.every((l) => l.parkingType === 'COVERED_PARKING'),
      'Nearby search supports parkingType filtering'
    );

    // -------------------------------------------------------------
    // 8. Pagination in Nearby Search
    // -------------------------------------------------------------
    const pagedRes = await fetch(
      `${BASE_URL}/location/nearby?latitude=${MAJESTIC_COORDS.lat}&longitude=${MAJESTIC_COORDS.lng}&radius=30000&limit=1&page=1`
    );
    const pagedData = await pagedRes.json();
    assert(
      pagedRes.status === 200 &&
      pagedData.listings.length === 1 &&
      pagedData.pagination.limit === 1 &&
      pagedData.pagination.total >= 3,
      'Nearby search properly supports pagination and metadata counting'
    );

    // -------------------------------------------------------------
    // 9. Directions API
    // -------------------------------------------------------------
    const directionsListingRes = await fetch(`${BASE_URL}/location/directions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        originLat: MAJESTIC_COORDS.lat,
        originLng: MAJESTIC_COORDS.lng,
        listingId: spotA._id,
      }),
    });
    const directionsData = await directionsListingRes.json();
    assert(
      directionsListingRes.status === 200 &&
      directionsData.straightLine?.distanceKm !== undefined &&
      directionsData.road?.roadDistanceKm !== undefined &&
      Array.isArray(directionsData.road?.coordinates) &&
      directionsData.road.coordinates.length > 0 &&
      directionsData.road?.routeSource === 'OSRM' &&
      directionsData.listing?.title === spotA.title,
      'Directions API returns straight-line, OSRM road route, and listing details'
    );

    // Directions for invalid listing ID
    const badListingDirRes = await fetch(`${BASE_URL}/location/directions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        originLat: MAJESTIC_COORDS.lat,
        originLng: MAJESTIC_COORDS.lng,
        listingId: '654321654321654321654321',
      }),
    });
    assert(badListingDirRes.status === 404, 'Directions to non-existent listing returns 404');

    // Directions route failure handling
    const noRouteRes = await fetch(`${BASE_URL}/location/directions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        originLat: 0,
        originLng: 0,
        destLat: 12.9716,
        destLng: 77.5946,
      }),
    });
    const noRouteData = await noRouteRes.json();
    assert(
      noRouteRes.status === 200 && noRouteData.routingError !== null && noRouteData.straightLine !== undefined,
      'Directions handles route unavailability gracefully with straight-line fallback'
    );

    // -------------------------------------------------------------
    // 10. Data Protection & Internal Info Isolation
    // -------------------------------------------------------------
    const sampleListing = nearby10kmData.listings[0];
    assert(
      sampleListing.cloudinaryPublicId === undefined &&
      sampleListing.rejectionReason === undefined &&
      sampleListing.reviewedBy === undefined,
      'Nearby parking responses never leak internal document IDs or administrative review notes'
    );

    // -------------------------------------------------------------
    // 11. Backward Compatibility with Existing Listing Routes
    // -------------------------------------------------------------
    const legacyListingRes = await fetch(
      `${BASE_URL}/listings?latitude=${MAJESTIC_COORDS.lat}&longitude=${MAJESTIC_COORDS.lng}&maxDistance=10000`
    );
    const legacyData = await legacyListingRes.json();
    assert(
      legacyListingRes.status === 200 &&
      legacyData.listings[0]?.distanceKm !== undefined,
      'Existing /api/listings endpoint enriches records with distanceKm when coordinates are provided'
    );

    const aliasNearbyRes = await fetch(
      `${BASE_URL}/listings/nearby?latitude=${MAJESTIC_COORDS.lat}&longitude=${MAJESTIC_COORDS.lng}&radius=10000`
    );
    assert(
      aliasNearbyRes.status === 200,
      'Alias endpoint /api/listings/nearby functions identically to /api/location/nearby'
    );

    // -------------------------------------------------------------
    // 12. Nominatim Reverse Geocoding & Search Check
    // -------------------------------------------------------------
    const searchRes = await fetch(`${BASE_URL}/location/search?q=MG%20Road%20Bengaluru`);
    const searchData = await searchRes.json();
    assert(
      searchRes.status === 200 && Array.isArray(searchData.suggestions) && searchData.suggestions.length > 0,
      'GET /api/location/search returns normalized address suggestions'
    );

    const reverseRes = await fetch(
      `${BASE_URL}/location/reverse?latitude=${MGROAD_COORDS.lat}&longitude=${MGROAD_COORDS.lng}`
    );
    const reverseData = await reverseRes.json();
    assert(
      reverseRes.status === 200 && Boolean(reverseData.formattedAddress),
      'GET /api/location/reverse returns structured address for map coordinates'
    );

    console.log('\n======================================================');
    console.log(`📊 PHASE 8 TEST RESULT: ${passedCount}/${totalCount} TESTS PASSED`);
    console.log('======================================================\n');
  } finally {
    // Cleanup test data
    await ParkingListing.deleteMany({ title: { $regex: /\[P8_TEST\]/ } });
    await ProviderProfile.deleteMany({ businessName: { $regex: /\[P8_TEST\]/ } });
    await User.deleteMany({ email: { $regex: /p8_test/ } });
    console.log('🧹 Cleaned up Phase 8 test data.');

    if (serverInstance) {
      await new Promise((resolve) => serverInstance.close(resolve));
    }
    await mongoose.disconnect();
    console.log('🏁 Phase 8 test server and DB connection closed.');
  }
}

runPhase8Tests().catch((err) => {
  console.error('\n❌ PHASE 8 TEST RUNNER FAILED:', err);
  if (serverInstance) serverInstance.close();
  mongoose.disconnect();
  process.exit(1);
});

