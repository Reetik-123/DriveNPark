import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import app from '../src/app.js';
import User from '../src/models/User.js';
import ProviderProfile from '../src/models/ProviderProfile.js';
import ParkingListing from '../src/models/ParkingListing.js';

const TEST_PORT = 5003;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}/api`;

async function runPhase4Tests() {
  console.log('\n======================================================');
  console.log('🧪 STARTING PHASE 4: PROVIDERS, LISTINGS & MODERATION');
  console.log('======================================================\n');

  // 1. Connect to MongoDB Atlas
  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: 'drivenpark',
  });
  console.log('✅ Connected to MongoDB Atlas for Phase 4 testing.');

  // Clean previous phase 4 test records
  const testUsers = await User.find({ email: /@test-phase4\.com$/i });
  const testUserIds = testUsers.map((u) => u._id);
  await ProviderProfile.deleteMany({ user: { $in: testUserIds } });
  await ParkingListing.deleteMany({ provider: { $in: testUserIds } });
  await User.deleteMany({ email: /@test-phase4\.com$/i });
  console.log('🧹 Cleaned previous phase 4 test records.\n');

  // 2. Start Test Server on 5003
  const server = await new Promise((resolve) => {
    const s = app.listen(TEST_PORT, '127.0.0.1', () => resolve(s));
  });

  const results = [];
  const recordResult = (testNum, description, passed, details = '') => {
    results.push({ testNum, description, passed, details });
    const symbol = passed ? '✅' : '❌';
    console.log(`${symbol} Test ${testNum}: ${description}`);
    if (details) {
      console.log(`   └─ ${details}`);
    }
  };

  try {
    // Setup test users: Finder, Provider 1, Provider 2, Admin
    const password = 'Password123!';

    // Finder
    const finderRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Finn Finder',
        email: 'finder@test-phase4.com',
        password,
        role: 'FINDER',
      }),
    });
    const finderData = await finderRes.json();
    const finderToken = finderData.accessToken;

    // Provider 1
    const provider1Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Paul Provider One',
        email: 'provider1@test-phase4.com',
        password,
        role: 'PROVIDER',
      }),
    });
    const provider1Data = await provider1Res.json();
    const provider1Token = provider1Data.accessToken;
    const provider1Id = provider1Data.user.id || provider1Data.user._id;

    // Provider 2
    const provider2Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Paula Provider Two',
        email: 'provider2@test-phase4.com',
        password,
        role: 'PROVIDER',
      }),
    });
    const provider2Data = await provider2Res.json();
    const provider2Token = provider2Data.accessToken;
    const provider2Id = provider2Data.user.id || provider2Data.user._id;

    // Admin (Direct DB creation to enforce no-public-admin-registration rule)
    const adminUser = new User({
      name: 'Adam Admin',
      email: 'admin@test-phase4.com',
      password,
      role: 'ADMIN',
      isActive: true,
    });
    await adminUser.save();

    const adminLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@test-phase4.com',
        password,
      }),
    });
    const adminLoginData = await adminLoginRes.json();
    const adminToken = adminLoginData.accessToken;

    let listing1Id = '';
    let listing2Id = '';
    let provider1ProfileId = '';

    // ---------------------------------------------------------
    // TEST 1: FINDER cannot create a provider profile (403)
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/provider/profile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finderToken}`,
        },
        body: JSON.stringify({
          phoneNumber: '+919876543210',
          address: '123 Finder Street, Bangalore',
        }),
      });
      const data = await res.json();
      const passed = res.status === 403 && data.success === false;
      recordResult(1, 'FINDER cannot create a provider profile', passed, `Status: ${res.status}`);
    }

    // ---------------------------------------------------------
    // TEST 2: PROVIDER can create a profile (201)
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/provider/profile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({
          phoneNumber: '+919876543210',
          businessName: 'Paul FastPark Solutions',
          address: '45 MG Road, Indiranagar, Bangalore',
          verificationStatus: 'VERIFIED', // Should be ignored and set to PENDING
        }),
      });
      const data = await res.json();
      const passed =
        res.status === 201 &&
        data.success === true &&
        data.profile.verificationStatus === 'PENDING' &&
        data.profile.phoneNumber === '+919876543210';
      if (passed) {
        provider1ProfileId = data.profile._id;
      }
      recordResult(
        2,
        'PROVIDER can create a profile',
        passed,
        `Status: ${res.status}, VerificationStatus: ${data.profile?.verificationStatus}`
      );
    }

    // ---------------------------------------------------------
    // TEST 3: Duplicate provider profile is rejected (409)
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/provider/profile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({
          phoneNumber: '+919999999999',
          address: 'Another address',
        }),
      });
      const data = await res.json();
      const passed = res.status === 409 && data.success === false;
      recordResult(
        3,
        'Duplicate provider profile is rejected',
        passed,
        `Status: ${res.status}, Message: "${data.message}"`
      );
    }

    // ---------------------------------------------------------
    // TEST 4: PROVIDER can create a listing (201)
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/provider/listings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({
          title: 'Prime Indiranagar Covered Garage',
          description: 'Spacious, secure covered parking space with 24/7 CCTV and automated shutter gate.',
          parkingType: 'COVERED_PARKING',
          vehicleTypes: ['CAR', 'SUV'],
          address: '45 100 Feet Road, Indiranagar',
          city: 'Bangalore',
          state: 'Karnataka',
          postalCode: '560038',
          location: {
            coordinates: [77.6412, 12.9784], // [lng, lat]
          },
          totalSpots: 5,
          availableSpots: 5,
          facilities: ['CCTV', 'COVERED_ROOF', 'SECURITY_GUARD'],
          hourlyRate: 50,
          dailyRate: 350,
        }),
      });
      const data = await res.json();
      const passed =
        res.status === 201 &&
        data.success === true &&
        Boolean(data.listing._id);
      if (passed) {
        listing1Id = data.listing._id;
      }
      recordResult(
        4,
        'PROVIDER can create a listing',
        passed,
        `Status: ${res.status}, Listing ID: ${listing1Id}`
      );
    }

    // ---------------------------------------------------------
    // TEST 5: Listing starts as DRAFT
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/provider/listings/${listing1Id}`, {
        headers: { Authorization: `Bearer ${provider1Token}` },
      });
      const data = await res.json();
      const passed =
        res.status === 200 &&
        data.success === true &&
        data.listing.status === 'DRAFT';
      recordResult(
        5,
        'Listing starts as DRAFT',
        passed,
        `Status: ${data.listing?.status}`
      );
    }

    // ---------------------------------------------------------
    // TEST 6: PROVIDER cannot directly set status to APPROVED
    // ---------------------------------------------------------
    {
      // Attempt 6a: Create listing with status: APPROVED
      const createRes = await fetch(`${BASE_URL}/provider/listings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({
          title: 'Direct Approval Exploit Attempt',
          description: 'Attempting to bypass admin review via payload status injection.',
          parkingType: 'DRIVEWAY',
          vehicleTypes: ['CAR'],
          address: '12 Bypass Lane',
          city: 'Bangalore',
          state: 'Karnataka',
          postalCode: '560038',
          location: { coordinates: [77.64, 12.97] },
          totalSpots: 2,
          availableSpots: 2,
          hourlyRate: 40,
          status: 'APPROVED', // Malicious status override attempt
        }),
      });
      const createData = await createRes.json();
      const exploitListingId = createData.listing?._id;

      // Attempt 6b: Update listing with status: APPROVED
      const updateRes = await fetch(`${BASE_URL}/provider/listings/${exploitListingId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({
          status: 'APPROVED',
        }),
      });
      const updateData = await updateRes.json();

      const passed =
        createData.listing?.status === 'DRAFT' &&
        updateData.listing?.status === 'DRAFT';

      // Clean up exploit listing
      await ParkingListing.findByIdAndDelete(exploitListingId);

      recordResult(
        6,
        'PROVIDER cannot directly set status to APPROVED',
        passed,
        `On Create: status=${createData.listing?.status}, On Update: status=${updateData.listing?.status}`
      );
    }

    // ---------------------------------------------------------
    // TEST 7: PROVIDER cannot access another provider's listing (403)
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/provider/listings/${listing1Id}`, {
        headers: { Authorization: `Bearer ${provider2Token}` },
      });
      const data = await res.json();
      const passed = res.status === 403 && data.success === false;
      recordResult(
        7,
        "PROVIDER cannot access another provider's listing",
        passed,
        `Status: ${res.status}, Message: "${data.message}"`
      );
    }

    // ---------------------------------------------------------
    // TEST 8: PROVIDER can submit a listing for review (PENDING_REVIEW)
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/provider/listings/${listing1Id}/submit`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${provider1Token}` },
      });
      const data = await res.json();
      const passed =
        res.status === 200 &&
        data.success === true &&
        data.listing.status === 'PENDING_REVIEW';
      recordResult(
        8,
        'PROVIDER can submit a listing for review',
        passed,
        `Status: ${res.status}, New listing status: ${data.listing?.status}`
      );
    }

    // ---------------------------------------------------------
    // TEST 9: FINDER cannot access pending listings through public APIs
    // ---------------------------------------------------------
    {
      // 9a: Check in public list
      const listRes = await fetch(`${BASE_URL}/listings`);
      const listData = await listRes.json();
      const foundInList = listData.listings.some((l) => l._id === listing1Id);

      // 9b: Check direct access to pending listing by ID
      const directRes = await fetch(`${BASE_URL}/listings/${listing1Id}`);
      const directData = await directRes.json();

      const passed =
        listRes.status === 200 &&
        !foundInList &&
        directRes.status === 404 &&
        directData.success === false;

      recordResult(
        9,
        'FINDER cannot access pending listings through public APIs',
        passed,
        `In public list: ${foundInList}, Direct GET: status=${directRes.status}`
      );
    }

    // ---------------------------------------------------------
    // TEST 10: ADMIN can view pending listings
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/admin/listings/pending`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      const hasPendingListing = data.listings?.some((l) => l._id === listing1Id);

      const passed =
        res.status === 200 &&
        data.success === true &&
        hasPendingListing === true;

      recordResult(
        10,
        'ADMIN can view pending listings',
        passed,
        `Status: ${res.status}, Pending count: ${data.listings?.length}, Found target: ${hasPendingListing}`
      );
    }

    // ---------------------------------------------------------
    // TEST 11: ADMIN can approve a listing
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/admin/listings/${listing1Id}/approve`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      const passed =
        res.status === 200 &&
        data.success === true &&
        data.listing.status === 'APPROVED' &&
        Boolean(data.listing.reviewedBy) &&
        Boolean(data.listing.reviewedAt);

      recordResult(
        11,
        'ADMIN can approve a listing',
        passed,
        `Status: ${res.status}, Listing status: ${data.listing?.status}, ReviewedBy: ${Boolean(data.listing?.reviewedBy)}`
      );
    }

    // ---------------------------------------------------------
    // TEST 12: Approved listings appear in public APIs
    // ---------------------------------------------------------
    {
      // First, Admin verifies Provider 1 profile so listings can be exposed publicly
      await fetch(`${BASE_URL}/admin/providers/${provider1ProfileId}/verification`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          verificationStatus: 'VERIFIED',
          verificationNote: 'Commercial documents verified.',
        }),
      });

      // 12a: In public search list
      const listRes = await fetch(`${BASE_URL}/listings?city=bangalore`);
      const listData = await listRes.json();
      const foundInList = listData.listings?.some((l) => l._id === listing1Id);

      // 12b: In public individual lookup
      const directRes = await fetch(`${BASE_URL}/listings/${listing1Id}`);
      const directData = await directRes.json();

      const passed =
        listRes.status === 200 &&
        foundInList &&
        directRes.status === 200 &&
        directData.listing?._id === listing1Id &&
        directData.listing?.status === 'APPROVED';

      recordResult(
        12,
        'Approved listings appear in public APIs',
        passed,
        `Public list found: ${foundInList}, Direct GET status: ${directRes.status}`
      );
    }

    // ---------------------------------------------------------
    // TEST 13: ADMIN can reject a listing with a reason
    // ---------------------------------------------------------
    {
      // Provider 2 creates a listing and submits it
      const createRes = await fetch(`${BASE_URL}/provider/listings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider2Token}`,
        },
        body: JSON.stringify({
          title: 'Dubious Parking Spot in Backyard',
          description: 'Unpaved backyard dirt ground, park at own risk.',
          parkingType: 'OPEN_PARKING',
          vehicleTypes: ['BIKE'],
          address: '77 Narrow Alley',
          city: 'Bangalore',
          state: 'Karnataka',
          postalCode: '560001',
          location: { coordinates: [77.58, 12.96] },
          totalSpots: 3,
          availableSpots: 3,
          hourlyRate: 20,
        }),
      });
      const createData = await createRes.json();
      listing2Id = createData.listing._id;

      await fetch(`${BASE_URL}/provider/listings/${listing2Id}/submit`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${provider2Token}` },
      });

      // Admin rejects with mandatory reason
      const rejectRes = await fetch(`${BASE_URL}/admin/listings/${listing2Id}/reject`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          rejectionReason: 'Parking surface is unpaved dirt and does not meet safety standards.',
        }),
      });
      const rejectData = await rejectRes.json();

      const passed =
        rejectRes.status === 200 &&
        rejectData.success === true &&
        rejectData.listing.status === 'REJECTED' &&
        rejectData.listing.rejectionReason.includes('safety standards');

      recordResult(
        13,
        'ADMIN can reject a listing with a reason',
        passed,
        `Status: ${rejectRes.status}, Reason: "${rejectData.listing?.rejectionReason}"`
      );
    }

    // ---------------------------------------------------------
    // TEST 14: Rejected and suspended listings remain hidden publicly
    // ---------------------------------------------------------
    {
      // Check rejected listing2
      const rejectedGet = await fetch(`${BASE_URL}/listings/${listing2Id}`);

      // Suspend listing1
      await fetch(`${BASE_URL}/admin/listings/${listing1Id}/suspend`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          reason: 'Routine safety compliance re-audit underway.',
        }),
      });
      const suspendedGet = await fetch(`${BASE_URL}/listings/${listing1Id}`);

      // Check public listings list count
      const publicList = await fetch(`${BASE_URL}/listings`);
      const publicData = await publicList.json();
      const containsRejected = publicData.listings?.some((l) => l._id === listing2Id);
      const containsSuspended = publicData.listings?.some((l) => l._id === listing1Id);

      const passed =
        rejectedGet.status === 404 &&
        suspendedGet.status === 404 &&
        !containsRejected &&
        !containsSuspended;

      recordResult(
        14,
        'Rejected and suspended listings remain hidden publicly',
        passed,
        `Rejected GET: ${rejectedGet.status}, Suspended GET: ${suspendedGet.status}, Public list contains any: ${containsRejected || containsSuspended}`
      );
    }

    // ---------------------------------------------------------
    // TEST 15: FINDER cannot access admin endpoints (403)
    // ---------------------------------------------------------
    {
      const pendingRes = await fetch(`${BASE_URL}/admin/listings/pending`, {
        headers: { Authorization: `Bearer ${finderToken}` },
      });
      const approveRes = await fetch(`${BASE_URL}/admin/listings/${listing1Id}/approve`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${finderToken}` },
      });

      const passed = pendingRes.status === 403 && approveRes.status === 403;
      recordResult(
        15,
        'FINDER cannot access admin endpoints',
        passed,
        `GET pending: ${pendingRes.status}, PATCH approve: ${approveRes.status}`
      );
    }

    // ---------------------------------------------------------
    // TEST 16: Invalid listing data is rejected (400)
    // ---------------------------------------------------------
    {
      // Invalid: availableSpots > totalSpots
      const res = await fetch(`${BASE_URL}/provider/listings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({
          title: 'Invalid Spots Count',
          description: 'This listing has more available spots than total spots.',
          parkingType: 'DRIVEWAY',
          vehicleTypes: ['CAR'],
          address: '44 Test St',
          city: 'Bangalore',
          state: 'Karnataka',
          postalCode: '560001',
          location: { coordinates: [77.5, 12.9] },
          totalSpots: 2,
          availableSpots: 10, // Invalid!
          hourlyRate: 50,
        }),
      });
      const data = await res.json();
      const passed = res.status === 400 && data.success === false;

      recordResult(
        16,
        'Invalid listing data is rejected',
        passed,
        `Status: ${res.status}, Error: "${data.message}"`
      );
    }

    // ---------------------------------------------------------
    // TEST 17: Location coordinates are validated correctly
    // ---------------------------------------------------------
    {
      // Invalid: Latitude > 90
      const res = await fetch(`${BASE_URL}/provider/listings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({
          title: 'Invalid Coordinates Listing',
          description: 'Testing longitude and latitude range enforcement boundary checks.',
          parkingType: 'DRIVEWAY',
          vehicleTypes: ['CAR'],
          address: '44 Test St',
          city: 'Bangalore',
          state: 'Karnataka',
          postalCode: '560001',
          location: { coordinates: [77.5, 195.0] }, // Invalid latitude > 90!
          totalSpots: 2,
          availableSpots: 2,
          hourlyRate: 50,
        }),
      });
      const data = await res.json();
      const passed =
        res.status === 400 &&
        data.success === false &&
        data.message.includes('Latitude');

      recordResult(
        17,
        'Location coordinates are validated correctly',
        passed,
        `Status: ${res.status}, Message: "${data.message}"`
      );
    }

    // ---------------------------------------------------------
    // TEST 18: Available spots auto-initializes to totalSpots = 1 (Bug 1 verification)
    // ---------------------------------------------------------
    let listingAutoSpots1Id;
    {
      const res = await fetch(`${BASE_URL}/provider/listings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({
          title: 'Single Spot Auto Availability Test',
          description: 'Testing automatic initialization of available spots when totalSpots is 1.',
          parkingType: 'DRIVEWAY',
          vehicleTypes: ['CAR'],
          address: '101 Single Spot Lane',
          city: 'Bangalore',
          state: 'Karnataka',
          postalCode: '560001',
          location: { coordinates: [77.6, 12.9] },
          totalSpots: 1,
          // availableSpots intentionally omitted
          hourlyRate: 60,
        }),
      });
      const data = await res.json();
      const passed =
        res.status === 201 &&
        data.success === true &&
        data.listing.totalSpots === 1 &&
        data.listing.availableSpots === 1;
      if (passed) {
        listingAutoSpots1Id = data.listing._id;
      }

      recordResult(
        18,
        'Available spots auto-initializes to totalSpots = 1 when omitted',
        passed,
        `Status: ${res.status}, totalSpots: ${data.listing?.totalSpots}, availableSpots: ${data.listing?.availableSpots}`
      );
    }

    // ---------------------------------------------------------
    // TEST 19: Available spots auto-initializes to totalSpots = 5 (Bug 1 multi-spot verification)
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/provider/listings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({
          title: 'Multi Spot Auto Availability Test',
          description: 'Testing automatic initialization of available spots when totalSpots is 5.',
          parkingType: 'COMMERCIAL_PARKING',
          vehicleTypes: ['CAR', 'SUV'],
          address: '505 Multi Spot Plaza',
          city: 'Bangalore',
          state: 'Karnataka',
          postalCode: '560001',
          location: { coordinates: [77.62, 12.93] },
          totalSpots: 5,
          // availableSpots intentionally omitted
          hourlyRate: 80,
        }),
      });
      const data = await res.json();
      const passed =
        res.status === 201 &&
        data.success === true &&
        data.listing.totalSpots === 5 &&
        data.listing.availableSpots === 5;

      recordResult(
        19,
        'Available spots auto-initializes to totalSpots = 5 when omitted',
        passed,
        `Status: ${res.status}, totalSpots: ${data.listing?.totalSpots}, availableSpots: ${data.listing?.availableSpots}`
      );
    }

    // ---------------------------------------------------------
    // TEST 20: Editing listing preserves existing availableSpots when omitted
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/provider/listings/${listingAutoSpots1Id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({
          description: 'Updated description without altering availability numbers.',
          hourlyRate: 75,
        }),
      });
      const data = await res.json();
      const passed =
        res.status === 200 &&
        data.success === true &&
        data.listing.availableSpots === 1 &&
        data.listing.hourlyRate === 75;

      recordResult(
        20,
        'Editing listing preserves existing availableSpots when omitted',
        passed,
        `Status: ${res.status}, availableSpots: ${data.listing?.availableSpots}, hourlyRate: ${data.listing?.hourlyRate}`
      );
    }

    // ---------------------------------------------------------
    // TEST 21: Validation rejects totalSpots < 1 and availableSpots > totalSpots
    // ---------------------------------------------------------
    {
      const res1 = await fetch(`${BASE_URL}/provider/listings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({
          title: 'Zero Spots Invalid',
          description: 'Testing totalSpots < 1 boundary.',
          parkingType: 'DRIVEWAY',
          vehicleTypes: ['CAR'],
          address: '0 Zero Lane',
          city: 'Bangalore',
          state: 'Karnataka',
          postalCode: '560001',
          location: { coordinates: [77.6, 12.9] },
          totalSpots: 0,
          hourlyRate: 50,
        }),
      });
      const data1 = await res1.json();

      const res2 = await fetch(`${BASE_URL}/provider/listings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({
          title: 'Exceeding Spots Invalid',
          description: 'Testing availableSpots > totalSpots boundary.',
          parkingType: 'DRIVEWAY',
          vehicleTypes: ['CAR'],
          address: '2 Exceeding Lane',
          city: 'Bangalore',
          state: 'Karnataka',
          postalCode: '560001',
          location: { coordinates: [77.6, 12.9] },
          totalSpots: 2,
          availableSpots: 4,
          hourlyRate: 50,
        }),
      });
      const data2 = await res2.json();

      const passed =
        res1.status === 400 &&
        data1.success === false &&
        res2.status === 400 &&
        data2.success === false &&
        data2.message.includes('Available spots cannot exceed total spots');

      recordResult(
        21,
        'Validation rejects totalSpots < 1 and availableSpots > totalSpots',
        passed,
        `Status1: ${res1.status}, Status2: ${res2.status}`
      );
    }

    // ---------------------------------------------------------
    // TEST 22: Provider can retrieve own profile via GET /api/provider/profile
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/provider/profile`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${provider1Token}`,
        },
      });
      const data = await res.json();
      const passed =
        res.status === 200 &&
        data.success === true &&
        data.profile._id === provider1ProfileId &&
        data.profile.user._id === provider1Id;

      recordResult(
        22,
        'Provider can retrieve own profile via GET /api/provider/profile',
        passed,
        `Status: ${res.status}, ProfileId: ${data.profile?._id}`
      );
    }

    // ---------------------------------------------------------
    // TEST 23: GET /api/provider/profile returns 404 when profile does not exist
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/provider/profile`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${provider2Token}`,
        },
      });
      const data = await res.json();
      const passed =
        res.status === 404 &&
        data.success === false &&
        data.message.includes('Provider profile not found');

      recordResult(
        23,
        'GET /api/provider/profile returns 404 when profile does not exist',
        passed,
        `Status: ${res.status}, Message: "${data.message}"`
      );
    }

    // ---------------------------------------------------------
    // TEST 24: Document upload fails with 404 when provider profile does not exist (Bug 2 verification)
    // ---------------------------------------------------------
    {
      const validPdfBuffer = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n%%EOF');
      const form = new FormData();
      const blob = new Blob([validPdfBuffer], { type: 'application/pdf' });
      form.append('document', blob, 'identity.pdf');
      form.append('documentType', 'GOVERNMENT_ID');

      const res = await fetch(`${BASE_URL}/provider/documents`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${provider2Token}`,
        },
        body: form,
      });
      const data = await res.json();
      const passed =
        res.status === 404 &&
        data.success === false &&
        data.message === 'Provider profile not found. Please create your profile first.';

      recordResult(
        24,
        'Document upload returns 404 with guidance when provider profile does not exist',
        passed,
        `Status: ${res.status}, Message: "${data.message}"`
      );
    }

    // ---------------------------------------------------------
    // TEST 25: Provider 2 creates profile and profiles remain strictly isolated
    // ---------------------------------------------------------
    let provider2ProfileId;
    {
      const res = await fetch(`${BASE_URL}/provider/profile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider2Token}`,
        },
        body: JSON.stringify({
          phoneNumber: '+919876543222',
          businessName: 'Paula City Spaces',
          address: '99 Residency Road, Bangalore',
        }),
      });
      const data = await res.json();
      const passed =
        res.status === 201 &&
        data.success === true &&
        data.profile.user.toString() === provider2Id.toString() &&
        data.profile.verificationStatus === 'PENDING';
      if (passed) {
        provider2ProfileId = data.profile._id;
      }

      // Verify Provider 2 GET /api/provider/profile returns their own profile
      const getRes = await fetch(`${BASE_URL}/provider/profile`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${provider2Token}`,
        },
      });
      const getData = await getRes.json();
      const isolated =
        getRes.status === 200 &&
        getData.profile._id === provider2ProfileId &&
        getData.profile._id !== provider1ProfileId;

      recordResult(
        25,
        'Provider 2 creates profile and profiles remain strictly isolated',
        passed && isolated,
        `Status: ${res.status}, ProfileId: ${provider2ProfileId}, Isolated: ${isolated}`
      );
    }

    // ---------------------------------------------------------
    // TEST 26: FINDER and ADMIN cannot access provider profile endpoints (403)
    // ---------------------------------------------------------
    {
      const finderGetRes = await fetch(`${BASE_URL}/provider/profile`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${finderToken}`,
        },
      });

      const adminGetRes = await fetch(`${BASE_URL}/provider/profile`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      });

      const passed = finderGetRes.status === 403 && adminGetRes.status === 403;

      recordResult(
        26,
        'FINDER and ADMIN cannot access provider profile endpoints (403)',
        passed,
        `Finder: ${finderGetRes.status}, Admin: ${adminGetRes.status}`
      );
    }

    // Clean up test data
    const usersToDelete = await User.find({ email: /@test-phase4\.com$/i });
    const idsToDelete = usersToDelete.map((u) => u._id);
    await ProviderProfile.deleteMany({ user: { $in: idsToDelete } });
    await ParkingListing.deleteMany({ provider: { $in: idsToDelete } });
    await User.deleteMany({ email: /@test-phase4\.com$/i });
    console.log('\n🧹 Phase 4 test data cleaned up successfully.');

  } catch (error) {
    console.error('\n❌ Unhandled test runner error:', error);
  } finally {
    server.close();
    await mongoose.disconnect();
    console.log('🏁 Test server and DB connection closed.\n');
  }

  // Summary
  const allPassed = results.length === 26 && results.every((r) => r.passed);
  console.log('======================================================');
  console.log(`📊 FINAL RESULT: ${results.filter((r) => r.passed).length}/${results.length} TESTS PASSED`);
  console.log('======================================================\n');

  if (!allPassed) {
    process.exit(1);
  }
}

runPhase4Tests();
