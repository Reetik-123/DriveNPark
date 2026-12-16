import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import app from '../src/app.js';
import User from '../src/models/User.js';
import ProviderProfile from '../src/models/ProviderProfile.js';
import ParkingListing from '../src/models/ParkingListing.js';
import ProviderDocument from '../src/models/ProviderDocument.js';

const TEST_PORT = 5004;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}/api`;

async function runFinderSearchTests() {
  console.log('\n======================================================');
  console.log('🧪 STARTING FINDER SEARCH & LISTINGS PUBLICATION TESTS');
  console.log('======================================================\n');

  // 1. Connect to MongoDB Atlas
  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: 'drivenpark',
  });
  console.log('✅ Connected to MongoDB Atlas for Finder Search testing.');

  // Clean previous test records
  const testUsers = await User.find({ email: /@test-finder-search\.com$/i });
  const testUserIds = testUsers.map((u) => u._id);
  await ProviderProfile.deleteMany({ user: { $in: testUserIds } });
  await ParkingListing.deleteMany({ provider: { $in: testUserIds } });
  await ProviderDocument.deleteMany({ user: { $in: testUserIds } });
  await User.deleteMany({ email: /@test-finder-search\.com$/i });
  console.log('🧹 Cleaned previous test records.\n');

  // 2. Start Test Server on 5004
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
    const password = 'Password123!';

    // Create Finder
    const finderUser = await User.create({
      name: 'Test Finder User',
      email: 'finder@test-finder-search.com',
      password,
      role: 'FINDER',
      isEmailVerified: true,
      isActive: true,
    });

    // Create Verified Provider
    const verifiedUser = await User.create({
      name: 'Verified Host',
      email: 'verified@test-finder-search.com',
      password,
      role: 'PROVIDER',
      isEmailVerified: true,
      isActive: true,
    });

    const verifiedProfile = await ProviderProfile.create({
      user: verifiedUser._id,
      phoneNumber: '+919876543210',
      businessName: 'Verified Spaces Ltd',
      address: 'Sector 17, Chandigarh',
      verificationStatus: 'VERIFIED',
      verificationNote: 'Verified during audit test',
    });

    // Create Unverified Provider (PENDING)
    const unverifiedUser = await User.create({
      name: 'Unverified Host',
      email: 'unverified@test-finder-search.com',
      password,
      role: 'PROVIDER',
      isEmailVerified: true,
      isActive: true,
    });

    const unverifiedProfile = await ProviderProfile.create({
      user: unverifiedUser._id,
      phoneNumber: '+919876543211',
      businessName: 'Unverified Spaces',
      address: 'Sector 22, Chandigarh',
      verificationStatus: 'PENDING',
      verificationNote: 'Pending review',
    });

    // Create sensitive ProviderDocument for verified provider
    await ProviderDocument.create({
      user: verifiedUser._id,
      provider: verifiedProfile._id,
      documentType: 'GOVERNMENT_ID',
      cloudinaryPublicId: 'drivenpark/test_secret_gov_id_12345',
      cloudinaryUrl: 'https://res.cloudinary.com/demo/image/upload/secret_gov_id.jpg',
      originalFilename: 'secret_passport.jpg',
      mimeType: 'image/jpeg',
      fileSize: 1048576,
      resourceType: 'image',
      format: 'jpg',
      verificationStatus: 'APPROVED',
    });

    // Seed Listings
    // L1: Approved + Verified Provider (Chandigarh, 50/hr)
    const listing1 = await ParkingListing.create({
      provider: verifiedUser._id,
      title: 'Chandigarh Central Park Spot',
      description: 'Covered and secure parking space in Sector 17',
      parkingType: 'COVERED_PARKING',
      vehicleTypes: ['CAR'],
      address: 'SCO 101, Sector 17',
      city: 'chandigarh',
      state: 'Chandigarh',
      country: 'India',
      postalCode: '160017',
      location: {
        type: 'Point',
        coordinates: [76.7794, 30.7333],
      },
      hourlyRate: 50,
      totalSpots: 5,
      availableSpots: 5,
      status: 'APPROVED',
    });

    // L2: Approved + UNVERIFIED Provider (Chandigarh, 60/hr) -> Must be hidden from search!
    const listing2 = await ParkingListing.create({
      provider: unverifiedUser._id,
      title: 'Unverified Provider Spot',
      description: 'Listing is approved but provider profile is still pending verification',
      parkingType: 'OPEN_PARKING',
      vehicleTypes: ['CAR'],
      address: 'SCO 202, Sector 22',
      city: 'chandigarh',
      state: 'Chandigarh',
      country: 'India',
      postalCode: '160022',
      location: {
        type: 'Point',
        coordinates: [76.7700, 30.7300],
      },
      hourlyRate: 60,
      totalSpots: 3,
      availableSpots: 3,
      status: 'APPROVED',
    });

    // L3: Pending Review + Verified Provider (Chandigarh, 40/hr) -> Must be hidden!
    const listing3 = await ParkingListing.create({
      provider: verifiedUser._id,
      title: 'Pending Listing Spot',
      description: 'Listing waiting for admin approval',
      parkingType: 'DRIVEWAY',
      vehicleTypes: ['CAR'],
      address: 'House 303, Sector 18',
      city: 'chandigarh',
      state: 'Chandigarh',
      country: 'India',
      postalCode: '160018',
      location: {
        type: 'Point',
        coordinates: [76.7850, 30.7350],
      },
      hourlyRate: 40,
      totalSpots: 2,
      availableSpots: 2,
      status: 'PENDING_REVIEW',
    });

    // L4: Rejected + Verified Provider (Chandigarh, 45/hr) -> Must be hidden!
    const listing4 = await ParkingListing.create({
      provider: verifiedUser._id,
      title: 'Rejected Listing Spot',
      description: 'Listing was rejected by admin',
      parkingType: 'OPEN_PARKING',
      vehicleTypes: ['CAR'],
      address: 'Plot 404, Sector 19',
      city: 'chandigarh',
      state: 'Chandigarh',
      country: 'India',
      postalCode: '160019',
      location: {
        type: 'Point',
        coordinates: [76.7900, 30.7380],
      },
      hourlyRate: 45,
      totalSpots: 1,
      availableSpots: 1,
      status: 'REJECTED',
      rejectionReason: 'Poor lighting and inadequate description',
    });

    // L5: Suspended + Verified Provider (Chandigarh, 55/hr) -> Must be hidden!
    const listing5 = await ParkingListing.create({
      provider: verifiedUser._id,
      title: 'Suspended Listing Spot',
      description: 'Listing was suspended by admin for safety violation',
      parkingType: 'PRIVATE_GARAGE',
      vehicleTypes: ['CAR'],
      address: 'Plot 505, Sector 20',
      city: 'chandigarh',
      state: 'Chandigarh',
      country: 'India',
      postalCode: '160020',
      location: {
        type: 'Point',
        coordinates: [76.7950, 30.7400],
      },
      hourlyRate: 55,
      totalSpots: 2,
      availableSpots: 2,
      status: 'SUSPENDED',
      suspensionReason: 'Safety dispute investigation',
    });

    // L6: Approved + Verified Provider (Chandigarh, 120/hr) -> Visible
    const listing6 = await ParkingListing.create({
      provider: verifiedUser._id,
      title: 'Chandigarh Premium Garage',
      description: 'Luxury garage with EV charging in Sector 9',
      parkingType: 'PRIVATE_GARAGE',
      vehicleTypes: ['CAR', 'SUV'],
      address: 'Bungalow 606, Sector 9',
      city: 'chandigarh',
      state: 'Chandigarh',
      country: 'India',
      postalCode: '160009',
      location: {
        type: 'Point',
        coordinates: [76.7910, 30.7490],
      },
      hourlyRate: 120,
      totalSpots: 4,
      availableSpots: 4,
      status: 'APPROVED',
    });

    // L7: Approved + Verified Provider in Different City (Mumbai, 150/hr) -> Visible in Mumbai
    const listing7 = await ParkingListing.create({
      provider: verifiedUser._id,
      title: 'Mumbai Marine Drive Spot',
      description: 'Prime parking spot near Marine Drive',
      parkingType: 'COMMERCIAL_PARKING',
      vehicleTypes: ['CAR'],
      address: 'Marine Drive Road, Nariman Point',
      city: 'mumbai',
      state: 'Maharashtra',
      country: 'India',
      postalCode: '400021',
      location: {
        type: 'Point',
        coordinates: [72.8238, 18.9220],
      },
      hourlyRate: 150,
      totalSpots: 10,
      availableSpots: 10,
      status: 'APPROVED',
    });

    console.log('✅ Seeded test users, provider profiles, documents, and 7 test listings.\n');

    // ----------------------------------------------------
    // TEST 1: Approved listing + verified provider is visible to Finder
    // ----------------------------------------------------
    const res1 = await fetch(`${BASE_URL}/listings?city=chandigarh`);
    const data1 = await res1.json();
    const l1Found = data1.listings?.some((l) => l._id.toString() === listing1._id.toString());
    recordResult(
      1,
      'Approved listing from verified provider is visible in GET /api/listings',
      res1.status === 200 && l1Found,
      `Status: ${res1.status}, Found Listing 1: ${l1Found}, Total returned: ${data1.listings?.length}`
    );

    // ----------------------------------------------------
    // TEST 2: Approved listing + unverified provider (status PENDING) is HIDDEN
    // ----------------------------------------------------
    const l2FoundInList = data1.listings?.some((l) => l._id.toString() === listing2._id.toString());
    const res2Single = await fetch(`${BASE_URL}/listings/${listing2._id}`);
    recordResult(
      2,
      'Approved listing from unverified provider (PENDING) is hidden from search and direct view',
      !l2FoundInList && res2Single.status === 404,
      `Hidden in search: ${!l2FoundInList}, Single fetch HTTP status: ${res2Single.status} (expected 404)`
    );

    // ----------------------------------------------------
    // TEST 3: Pending listing + verified provider is HIDDEN
    // ----------------------------------------------------
    const l3FoundInList = data1.listings?.some((l) => l._id.toString() === listing3._id.toString());
    const res3Single = await fetch(`${BASE_URL}/listings/${listing3._id}`);
    recordResult(
      3,
      'Pending review listing is hidden from public search and single listing view',
      !l3FoundInList && res3Single.status === 404,
      `Hidden in search: ${!l3FoundInList}, Single fetch HTTP status: ${res3Single.status} (expected 404)`
    );

    // ----------------------------------------------------
    // TEST 4: Rejected listing is HIDDEN
    // ----------------------------------------------------
    const l4FoundInList = data1.listings?.some((l) => l._id.toString() === listing4._id.toString());
    const res4Single = await fetch(`${BASE_URL}/listings/${listing4._id}`);
    recordResult(
      4,
      'Rejected listing is hidden from public search and single listing view',
      !l4FoundInList && res4Single.status === 404,
      `Hidden in search: ${!l4FoundInList}, Single fetch HTTP status: ${res4Single.status} (expected 404)`
    );

    // ----------------------------------------------------
    // TEST 5: Suspended listing is HIDDEN
    // ----------------------------------------------------
    const l5FoundInList = data1.listings?.some((l) => l._id.toString() === listing5._id.toString());
    const res5Single = await fetch(`${BASE_URL}/listings/${listing5._id}`);
    recordResult(
      5,
      'Suspended listing is hidden from public search and single listing view',
      !l5FoundInList && res5Single.status === 404,
      `Hidden in search: ${!l5FoundInList}, Single fetch HTTP status: ${res5Single.status} (expected 404)`
    );

    // ----------------------------------------------------
    // TEST 6: City search works case-insensitively ('chandigarh', 'Chandigarh', 'CHANDIGARH')
    // ----------------------------------------------------
    const resUpper = await fetch(`${BASE_URL}/listings?city=CHANDIGARH`);
    const dataUpper = await resUpper.json();
    const resTitle = await fetch(`${BASE_URL}/listings?city=Chandigarh`);
    const dataTitle = await resTitle.json();

    const upperIds = (dataUpper.listings || []).map((l) => l._id.toString());
    const titleIds = (dataTitle.listings || []).map((l) => l._id.toString());

    const caseInsensitivePassed =
      upperIds.includes(listing1._id.toString()) &&
      upperIds.includes(listing6._id.toString()) &&
      titleIds.includes(listing1._id.toString()) &&
      titleIds.includes(listing6._id.toString());

    recordResult(
      6,
      'City search works case-insensitively (chandigarh / Chandigarh / CHANDIGARH)',
      caseInsensitivePassed,
      `Upper count: ${upperIds.length}, Title count: ${titleIds.length}. Both contain L1 and L6.`
    );

    // ----------------------------------------------------
    // TEST 7: City search handles surrounding whitespace ('   Chandigarh   ')
    // ----------------------------------------------------
    const resWhitespace = await fetch(`${BASE_URL}/listings?city=${encodeURIComponent('   Chandigarh   ')}`);
    const dataWhitespace = await resWhitespace.json();
    const wsIds = (dataWhitespace.listings || []).map((l) => l._id.toString());
    const whitespacePassed =
      wsIds.includes(listing1._id.toString()) && wsIds.includes(listing6._id.toString());

    recordResult(
      7,
      'City search handles surrounding whitespace without breaking ("   Chandigarh   ")',
      whitespacePassed,
      `Returned count: ${wsIds.length}, contains L1 and L6: ${whitespacePassed}`
    );

    // ----------------------------------------------------
    // TEST 8: Search for a different city ('Mumbai') does NOT return Chandigarh listings
    // ----------------------------------------------------
    const resMumbai = await fetch(`${BASE_URL}/listings?city=Mumbai`);
    const dataMumbai = await resMumbai.json();
    const mumbaiIds = (dataMumbai.listings || []).map((l) => l._id.toString());
    const mumbaiOnlyPassed =
      mumbaiIds.includes(listing7._id.toString()) &&
      !mumbaiIds.includes(listing1._id.toString()) &&
      !mumbaiIds.includes(listing6._id.toString());

    recordResult(
      8,
      'Search for "Mumbai" returns Mumbai listing and excludes Chandigarh listings',
      mumbaiOnlyPassed,
      `Mumbai count: ${mumbaiIds.length}, contains L7: ${mumbaiIds.includes(listing7._id.toString())}, excludes L1/L6: ${!mumbaiIds.includes(listing1._id.toString())}`
    );

    // ----------------------------------------------------
    // TEST 9: Finder public endpoint returns populated provider details without private documents
    // ----------------------------------------------------
    const publicL1 = data1.listings?.find((l) => l._id.toString() === listing1._id.toString());
    const hasNameAndEmail = publicL1?.provider?.name === 'Verified Host' && publicL1?.provider?.email === 'verified@test-finder-search.com';
    const noPassword = publicL1?.provider?.password === undefined;
    const noDocumentLeak =
      publicL1?.cloudinaryPublicId === undefined &&
      publicL1?.provider?.cloudinaryPublicId === undefined &&
      publicL1?.documents === undefined;

    recordResult(
      9,
      'Public listing endpoint returns safe provider details without private documents or passwords',
      hasNameAndEmail && noPassword && noDocumentLeak,
      `Provider: ${JSON.stringify(publicL1?.provider)}, No leaks detected: ${noPassword && noDocumentLeak}`
    );

    // ----------------------------------------------------
    // TEST 10: Pagination and price filtering work accurately
    // ----------------------------------------------------
    // Page 1 with limit 1
    const resPage1 = await fetch(`${BASE_URL}/listings?city=chandigarh&page=1&limit=1`);
    const dataPage1 = await resPage1.json();

    // Max hourly rate filter <= 60 (should include L1:50, exclude L6:120)
    const resCheap = await fetch(`${BASE_URL}/listings?city=chandigarh&maxHourlyRate=60`);
    const dataCheap = await resCheap.json();
    const cheapIds = (dataCheap.listings || []).map((l) => l._id.toString());

    // Min hourly rate filter >= 100 (should include L6:120, exclude L1:50)
    const resExpensive = await fetch(`${BASE_URL}/listings?city=chandigarh&minHourlyRate=100`);
    const dataExpensive = await resExpensive.json();
    const expIds = (dataExpensive.listings || []).map((l) => l._id.toString());

    const paginationAndFiltersPassed =
      dataPage1.listings?.length === 1 &&
      dataPage1.pagination?.total >= 2 &&
      cheapIds.includes(listing1._id.toString()) &&
      !cheapIds.includes(listing6._id.toString()) &&
      expIds.includes(listing6._id.toString()) &&
      !expIds.includes(listing1._id.toString());

    recordResult(
      10,
      'Pagination (limit=1) and price filters (maxHourlyRate=60, minHourlyRate=100) work accurately',
      paginationAndFiltersPassed,
      `Page 1 items: ${dataPage1.listings?.length}, Cheap count: ${cheapIds.length}, Expensive count: ${expIds.length}`
    );

  } catch (error) {
    console.error('❌ Unexpected error during test run:', error);
  } finally {
    // Cleanup test records
    console.log('\n🧹 Cleaning up test records from MongoDB Atlas...');
    const testUsers = await User.find({ email: /@test-finder-search\.com$/i });
    const testUserIds = testUsers.map((u) => u._id);
    await ProviderProfile.deleteMany({ user: { $in: testUserIds } });
    await ParkingListing.deleteMany({ provider: { $in: testUserIds } });
    await ProviderDocument.deleteMany({ user: { $in: testUserIds } });
    await User.deleteMany({ email: /@test-finder-search\.com$/i });

    server.close();
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB Atlas and shut down test server.\n');

    // Summary
    const totalTests = results.length;
    const passedTests = results.filter((r) => r.passed).length;
    console.log('======================================================');
    console.log(`📊 FINDER SEARCH TEST SUMMARY: ${passedTests}/${totalTests} PASSED`);
    console.log('======================================================\n');

    if (passedTests < totalTests) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  }
}

runFinderSearchTests();

