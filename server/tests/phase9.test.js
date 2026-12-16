import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import app from '../src/app.js';
import User from '../src/models/User.js';
import ProviderProfile from '../src/models/ProviderProfile.js';
import ParkingListing from '../src/models/ParkingListing.js';
import Booking from '../src/models/Booking.js';
import Payment from '../src/models/Payment.js';
import Negotiation from '../src/models/Negotiation.js';

const TEST_PORT = 5009;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}/api`;

async function runPhase9Tests() {
  console.log('\n======================================================');
  console.log('🧪 STARTING PHASE 9: PRICE NEGOTIATION TEST SUITE');
  console.log('======================================================\n');

  // 1. Connect to MongoDB Atlas
  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: 'drivenpark',
  });
  console.log('✅ Connected to MongoDB Atlas for Phase 9 testing.');

  // Clean previous test records
  const testUsers = await User.find({ email: /@test-phase9\.com$/i });
  const testUserIds = testUsers.map((u) => u._id);
  await Payment.deleteMany({ finder: { $in: testUserIds } });
  await Booking.deleteMany({
    $or: [{ finder: { $in: testUserIds } }, { provider: { $in: testUserIds } }],
  });
  await Negotiation.deleteMany({
    $or: [{ finder: { $in: testUserIds } }, { provider: { $in: testUserIds } }],
  });
  await ParkingListing.deleteMany({ provider: { $in: testUserIds } });
  await ProviderProfile.deleteMany({ user: { $in: testUserIds } });
  await User.deleteMany({ email: /@test-phase9\.com$/i });
  console.log('🧹 Cleaned previous phase 9 test records.\n');

  // 2. Start Test Server on 5009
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
    if (!passed) {
      throw new Error(`Test ${testNum} failed: ${description} - ${details}`);
    }
  };

  try {
    const password = 'Password123!';

    // Setup Actors:
    // Finder 1
    const finder1Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Alice Finder',
        email: 'alice.finder@test-phase9.com',
        password,
        role: 'FINDER',
      }),
    });
    const finder1Data = await finder1Res.json();
    const finder1Token = finder1Data.accessToken;
    const finder1Id = finder1Data.user.id || finder1Data.user._id;

    // Finder 2 (independent finder for auth isolation tests)
    const finder2Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Bob Finder',
        email: 'bob.finder@test-phase9.com',
        password,
        role: 'FINDER',
      }),
    });
    const finder2Data = await finder2Res.json();
    const finder2Token = finder2Data.accessToken;
    const finder2Id = finder2Data.user.id || finder2Data.user._id;

    // Provider 1 (verified provider)
    const provider1Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Paul Provider',
        email: 'paul.provider@test-phase9.com',
        password,
        role: 'PROVIDER',
      }),
    });
    const provider1Data = await provider1Res.json();
    const provider1Token = provider1Data.accessToken;
    const provider1Id = provider1Data.user.id || provider1Data.user._id;

    // Verified ProviderProfile for Provider 1
    const profile1 = new ProviderProfile({
      user: provider1Id,
      phoneNumber: '+919111122222',
      address: '12 Residency Road, Bangalore',
      verificationStatus: 'VERIFIED',
    });
    await profile1.save();

    // Provider 2 (different verified provider for isolation tests)
    const provider2Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Pam Provider',
        email: 'pam.provider@test-phase9.com',
        password,
        role: 'PROVIDER',
      }),
    });
    const provider2Data = await provider2Res.json();
    const provider2Token = provider2Data.accessToken;
    const provider2Id = provider2Data.user.id || provider2Data.user._id;

    const profile2 = new ProviderProfile({
      user: provider2Id,
      phoneNumber: '+919333344444',
      address: '44 MG Road, Bangalore',
      verificationStatus: 'VERIFIED',
    });
    await profile2.save();

    // Provider 3 (UNVERIFIED provider)
    const provider3Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Unverified Provider',
        email: 'unverified.provider@test-phase9.com',
        password,
        role: 'PROVIDER',
      }),
    });
    const provider3Data = await provider3Res.json();
    const provider3Token = provider3Data.accessToken;
    const provider3Id = provider3Data.user.id || provider3Data.user._id;

    const profile3 = new ProviderProfile({
      user: provider3Id,
      phoneNumber: '+919555566666',
      address: '99 Outer Ring Road, Bangalore',
      verificationStatus: 'PENDING',
    });
    await profile3.save();

    // Approved Listing 1 owned by Provider 1 (Rate: ₹100/hr)
    const listing1 = new ParkingListing({
      provider: provider1Id,
      title: 'Indiranagar Prime Covered Bay',
      description: 'CCTV monitored secure parking space.',
      parkingType: 'COVERED_PARKING',
      vehicleTypes: ['CAR'],
      address: '100 100 Feet Road',
      city: 'bangalore',
      state: 'Karnataka',
      country: 'India',
      postalCode: '560038',
      location: {
        type: 'Point',
        coordinates: [77.6412, 12.9784],
      },
      totalSpots: 5,
      availableSpots: 5,
      hourlyRate: 100,
      status: 'APPROVED',
    });
    await listing1.save();

    // Draft / Unapproved Listing owned by Provider 1
    const draftListing = new ParkingListing({
      provider: provider1Id,
      title: 'Draft Unapproved Parking Bay',
      description: 'Under construction.',
      parkingType: 'OPEN_PARKING',
      vehicleTypes: ['CAR'],
      address: '50 80 Feet Road',
      city: 'bangalore',
      state: 'Karnataka',
      country: 'India',
      postalCode: '560038',
      location: {
        type: 'Point',
        coordinates: [77.645, 12.975],
      },
      totalSpots: 2,
      availableSpots: 2,
      hourlyRate: 80,
      status: 'DRAFT',
    });
    await draftListing.save();

    // Listing owned by Unverified Provider 3
    const unverifiedProviderListing = new ParkingListing({
      provider: provider3Id,
      title: 'Unverified Provider Bay',
      description: 'Pending verification.',
      parkingType: 'OPEN_PARKING',
      vehicleTypes: ['CAR'],
      address: '22 Outer Ring Road',
      city: 'bangalore',
      state: 'Karnataka',
      country: 'India',
      postalCode: '560103',
      location: {
        type: 'Point',
        coordinates: [77.69, 12.92],
      },
      totalSpots: 2,
      availableSpots: 2,
      hourlyRate: 60,
      status: 'APPROVED',
    });
    await unverifiedProviderListing.save();

    // Common future booking window (tomorrow, 2 hours)
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(10, 0, 0, 0);
    const startTimeIso = tomorrow.toISOString();

    const endTime = new Date(tomorrow);
    endTime.setHours(12, 0, 0, 0);
    const endTimeIso = endTime.toISOString();

    console.log('--- 1. OFFER CREATION & VALIDATION TESTS ---');

    // TEST 1: Finder creates valid price offer on approved listing
    let createdOffer1Id;
    {
      const res = await fetch(`${BASE_URL}/negotiations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          listingId: listing1._id.toString(),
          proposedHourlyRate: 70,
          startTime: startTimeIso,
          endTime: endTimeIso,
          spotsRequested: 1,
          message: 'Can you do ₹70/hr for 2 hours?',
        }),
      });
      const data = await res.json();
      const passed =
        res.status === 201 &&
        data.negotiation &&
        data.negotiation.status === 'PENDING' &&
        data.negotiation.originalHourlyRate === 100 &&
        data.negotiation.proposedHourlyRate === 70 &&
        data.negotiation.history?.length === 1 &&
        data.negotiation.history[0].action === 'OFFER' &&
        data.negotiation.history[0].amount === 70;
      createdOffer1Id = data.negotiation?._id;
      recordResult(
        1,
        'Finder creates valid price offer on approved listing (201 Created)',
        passed,
        `Status: ${data.negotiation?.status}, Proposed: ₹${data.negotiation?.proposedHourlyRate}/hr, Original: ₹${data.negotiation?.originalHourlyRate}/hr`
      );
    }

    // TEST 2: Zero or negative offered price is rejected with 400 Bad Request
    {
      const res = await fetch(`${BASE_URL}/negotiations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          listingId: listing1._id.toString(),
          proposedHourlyRate: 0,
          startTime: startTimeIso,
          endTime: endTimeIso,
          spotsRequested: 1,
        }),
      });
      const data = await res.json();
      const passed =
        res.status === 400 &&
        (data.message?.includes('greater than zero') || data.message?.includes('positive'));
      recordResult(
        2,
        'Zero or negative offered rate rejected with 400 Bad Request',
        passed,
        `HTTP ${res.status}: ${data.message}`
      );
    }

    // TEST 3: Excessively high price (> 100,000) or non-numeric price rejected with 400
    {
      const res = await fetch(`${BASE_URL}/negotiations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          listingId: listing1._id.toString(),
          proposedHourlyRate: 150000,
          startTime: startTimeIso,
          endTime: endTimeIso,
          spotsRequested: 1,
        }),
      });
      const data = await res.json();
      const passed = res.status === 400 && data.message?.includes('100,000');
      recordResult(
        3,
        'Excessively high offered rate (> 100,000) rejected with 400 Bad Request',
        passed,
        `HTTP ${res.status}: ${data.message}`
      );
    }

    // TEST 4: User cannot make offer on their own listing (400 Bad Request) and Provider role is barred (403)
    {
      // 4a: Provider role calling offer endpoint is blocked by RBAC
      const providerRes = await fetch(`${BASE_URL}/negotiations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({
          listingId: listing1._id.toString(),
          proposedHourlyRate: 50,
          startTime: startTimeIso,
          endTime: endTimeIso,
          spotsRequested: 1,
        }),
      });
      const providerData = await providerRes.json();
      const rbacBlocked = providerRes.status === 403;

      // 4b: Finder who owns a listing cannot submit offer on their own listing (400 Bad Request)
      const finderProfile = new ProviderProfile({
        user: finder1Id,
        phoneNumber: '+919999988888',
        address: '99 Self Street',
        verificationStatus: 'VERIFIED',
      });
      await finderProfile.save();

      const finderOwnListing = new ParkingListing({
        provider: finder1Id,
        title: 'Finder Own Garage',
        description: 'Finder self owned space.',
        parkingType: 'COVERED_PARKING',
        vehicleTypes: ['CAR'],
        address: '99 Self Street',
        city: 'bangalore',
        state: 'Karnataka',
        country: 'India',
        postalCode: '560038',
        location: {
          type: 'Point',
          coordinates: [77.6412, 12.9784],
        },
        totalSpots: 2,
        availableSpots: 2,
        hourlyRate: 100,
        status: 'APPROVED',
      });
      await finderOwnListing.save();

      const ownOfferRes = await fetch(`${BASE_URL}/negotiations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          listingId: finderOwnListing._id.toString(),
          proposedHourlyRate: 50,
          startTime: startTimeIso,
          endTime: endTimeIso,
          spotsRequested: 1,
        }),
      });
      const ownOfferData = await ownOfferRes.json();
      const ownBlocked = ownOfferRes.status === 400 && ownOfferData.message?.includes('own');

      const passed = rbacBlocked && ownBlocked;
      recordResult(
        4,
        'Users cannot make price offers on their own listings (400 Bad Request) and Provider role blocked (403)',
        passed,
        `RBAC: HTTP ${providerRes.status}, Self-Offer: HTTP ${ownOfferRes.status} (${ownOfferData.message})`
      );
    }

    // TEST 5: Unapproved (DRAFT) listing cannot receive offers (400 Bad Request)
    {
      const res = await fetch(`${BASE_URL}/negotiations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          listingId: draftListing._id.toString(),
          proposedHourlyRate: 50,
          startTime: startTimeIso,
          endTime: endTimeIso,
          spotsRequested: 1,
        }),
      });
      const data = await res.json();
      const passed = res.status === 400 && data.message?.includes('approved');
      recordResult(
        5,
        'Unapproved (DRAFT) listing cannot receive offers (400 Bad Request)',
        passed,
        `HTTP ${res.status}: ${data.message}`
      );
    }

    // TEST 6: Listing belonging to unverified provider cannot receive offers (400 Bad Request)
    {
      const res = await fetch(`${BASE_URL}/negotiations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          listingId: unverifiedProviderListing._id.toString(),
          proposedHourlyRate: 40,
          startTime: startTimeIso,
          endTime: endTimeIso,
          spotsRequested: 1,
        }),
      });
      const data = await res.json();
      const passed = res.status === 400 && data.message?.includes('verified');
      recordResult(
        6,
        'Listing belonging to unverified provider cannot receive offers (400 Bad Request)',
        passed,
        `HTTP ${res.status}: ${data.message}`
      );
    }

    // TEST 7: Invalid time window (startTime in past or endTime <= startTime) rejected with 400
    {
      const pastTime = new Date(Date.now() - 3600000).toISOString();
      const res = await fetch(`${BASE_URL}/negotiations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          listingId: listing1._id.toString(),
          proposedHourlyRate: 80,
          startTime: pastTime,
          endTime: endTimeIso,
          spotsRequested: 1,
        }),
      });
      const data = await res.json();
      const passed = res.status === 400 && data.message?.includes('future');
      recordResult(
        7,
        'Reservation start time in the past rejected with 400 Bad Request',
        passed,
        `HTTP ${res.status}: ${data.message}`
      );
    }

    console.log('\n--- 2. ACCESS CONTROL & RETRIEVAL TESTS ---');

    // TEST 8: Provider can view incoming offers for their own listings
    {
      const res = await fetch(`${BASE_URL}/negotiations/incoming`, {
        headers: { Authorization: `Bearer ${provider1Token}` },
      });
      const data = await res.json();
      const found = data.negotiations?.some((n) => n._id === createdOffer1Id);
      const passed = res.status === 200 && found;
      recordResult(
        8,
        'Provider can view incoming offers for their listings (GET /api/negotiations/incoming)',
        passed,
        `Found offer ${createdOffer1Id} in incoming list (count: ${data.negotiations?.length})`
      );
    }

    // TEST 9: Provider cannot view incoming offers intended for a different provider
    {
      const res = await fetch(`${BASE_URL}/negotiations/incoming`, {
        headers: { Authorization: `Bearer ${provider2Token}` },
      });
      const data = await res.json();
      const found = data.negotiations?.some((n) => n._id === createdOffer1Id);
      const passed = res.status === 200 && !found;
      recordResult(
        9,
        'Provider 2 cannot see Provider 1 incoming offers (cross-provider isolation)',
        passed,
        `Provider 2 incoming count: ${data.negotiations?.length || 0}, Target offer absent: ${!found}`
      );
    }

    // TEST 10: Unauthorized user (Finder 2) cannot access another finder's negotiation by ID (403 Forbidden)
    {
      const res = await fetch(`${BASE_URL}/negotiations/${createdOffer1Id}`, {
        headers: { Authorization: `Bearer ${finder2Token}` },
      });
      const data = await res.json();
      const passed = res.status === 403 && data.message?.toLowerCase().includes('authorized');
      recordResult(
        10,
        'Unauthorized user cannot view negotiation details by ID (403 Forbidden)',
        passed,
        `HTTP ${res.status}: ${data.message}`
      );
    }

    console.log('\n--- 3. PROVIDER ACCEPT, REJECT & COUNTEROFFER TESTS ---');

    // TEST 11: Provider can accept an offer (status becomes ACCEPTED, agreedHourlyRate set)
    {
      const res = await fetch(`${BASE_URL}/negotiations/${createdOffer1Id}/accept`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({ message: 'Agreed! Happy to host you.' }),
      });
      const data = await res.json();
      const passed =
        res.status === 200 &&
        data.negotiation?.status === 'ACCEPTED' &&
        data.negotiation?.agreedHourlyRate === 70 &&
        data.negotiation?.history?.length === 2 &&
        data.negotiation?.history[1].action === 'ACCEPT';
      recordResult(
        11,
        'Provider accepts price offer (status -> ACCEPTED, agreedHourlyRate: 70)',
        passed,
        `Agreed Rate: ₹${data.negotiation?.agreedHourlyRate}/hr, Status: ${data.negotiation?.status}`
      );
    }

    // TEST 12: Provider cannot counter or reject an already ACCEPTED negotiation (400 Bad Request)
    {
      const res = await fetch(`${BASE_URL}/negotiations/${createdOffer1Id}/counter`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({ proposedHourlyRate: 85 }),
      });
      const data = await res.json();
      const passed =
        res.status === 400 &&
        (data.message?.includes('counter') || data.message?.includes('ACCEPTED'));
      recordResult(
        12,
        'Cannot counteroffer on an already ACCEPTED negotiation (400 Bad Request)',
        passed,
        `HTTP ${res.status}: ${data.message}`
      );
    }

    // Create a 2nd offer for rejection testing
    let offer2Id;
    {
      const res = await fetch(`${BASE_URL}/negotiations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          listingId: listing1._id.toString(),
          proposedHourlyRate: 40,
          startTime: startTimeIso,
          endTime: endTimeIso,
          spotsRequested: 1,
          message: 'Can I get 60% off?',
        }),
      });
      const data = await res.json();
      offer2Id = data.negotiation._id;
    }

    // TEST 13: Provider cannot reject offer without providing a reason (400 Bad Request)
    {
      const res = await fetch(`${BASE_URL}/negotiations/${offer2Id}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({ reason: '' }),
      });
      const data = await res.json();
      const passed = res.status === 400 && data.message?.includes('reason');
      recordResult(
        13,
        'Provider cannot reject offer without reason (400 Bad Request)',
        passed,
        `HTTP ${res.status}: ${data.message}`
      );
    }

    // TEST 14: Provider can reject pending offer with a valid reason (status becomes REJECTED)
    {
      const res = await fetch(`${BASE_URL}/negotiations/${offer2Id}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({ reason: 'Rate too low during peak demand.' }),
      });
      const data = await res.json();
      const passed =
        res.status === 200 &&
        data.negotiation?.status === 'REJECTED' &&
        data.negotiation?.history?.slice(-1)[0]?.action === 'REJECT';
      recordResult(
        14,
        'Provider rejects offer with reason (status -> REJECTED)',
        passed,
        `Status: ${data.negotiation?.status}, Message: "${data.negotiation?.history?.slice(-1)[0]?.message}"`
      );
    }

    // Create a 3rd offer for counteroffer flow
    let offer3Id;
    {
      const res = await fetch(`${BASE_URL}/negotiations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          listingId: listing1._id.toString(),
          proposedHourlyRate: 60,
          startTime: startTimeIso,
          endTime: endTimeIso,
          spotsRequested: 1,
          message: 'Can you do 60/hr?',
        }),
      });
      const data = await res.json();
      offer3Id = data.negotiation._id;
    }

    // TEST 15: Provider cannot counter with zero or negative rate (400 Bad Request)
    {
      const res = await fetch(`${BASE_URL}/negotiations/${offer3Id}/counter`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({ proposedHourlyRate: -10 }),
      });
      const data = await res.json();
      const passed =
        res.status === 400 &&
        (data.message?.includes('greater than zero') || data.message?.includes('positive'));
      recordResult(
        15,
        'Provider counteroffer with negative price rejected (400 Bad Request)',
        passed,
        `HTTP ${res.status}: ${data.message}`
      );
    }

    // TEST 16: Provider makes valid counteroffer (status -> COUNTERED, proposedHourlyRate updated)
    {
      const res = await fetch(`${BASE_URL}/negotiations/${offer3Id}/counter`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({
          proposedHourlyRate: 80,
          message: 'Best I can do is ₹80/hr.',
        }),
      });
      const data = await res.json();
      const passed =
        res.status === 200 &&
        data.negotiation?.status === 'COUNTERED' &&
        data.negotiation?.proposedHourlyRate === 80 &&
        data.negotiation?.history?.slice(-1)[0]?.action === 'COUNTER' &&
        data.negotiation?.history?.slice(-1)[0]?.role === 'PROVIDER' &&
        data.negotiation?.history?.slice(-1)[0]?.amount === 80;
      recordResult(
        16,
        'Provider makes counteroffer (status -> COUNTERED, proposedHourlyRate: 80)',
        passed,
        `Status: ${data.negotiation?.status}, New Proposed: ₹${data.negotiation?.proposedHourlyRate}/hr`
      );
    }

    // TEST 17: Finder can accept Provider counteroffer (status -> ACCEPTED, agreedHourlyRate set)
    {
      const res = await fetch(`${BASE_URL}/negotiations/${offer3Id}/accept`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({ message: 'Accepted counteroffer of ₹80/hr.' }),
      });
      const data = await res.json();
      const passed =
        res.status === 200 &&
        data.negotiation?.status === 'ACCEPTED' &&
        data.negotiation?.agreedHourlyRate === 80 &&
        data.negotiation?.history?.slice(-1)[0]?.action === 'ACCEPT' &&
        data.negotiation?.history?.slice(-1)[0]?.role === 'FINDER';
      recordResult(
        17,
        'Finder accepts Provider counteroffer (status -> ACCEPTED, agreedHourlyRate: 80)',
        passed,
        `Agreed Rate: ₹${data.negotiation?.agreedHourlyRate}/hr, Status: ${data.negotiation?.status}`
      );
    }

    console.log('\n--- 4. FINDER WITHDRAWAL & EXPIRY TESTS ---');

    // Create 4th offer for withdrawal
    let offer4Id;
    {
      const res = await fetch(`${BASE_URL}/negotiations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          listingId: listing1._id.toString(),
          proposedHourlyRate: 65,
          startTime: startTimeIso,
          endTime: endTimeIso,
          spotsRequested: 1,
        }),
      });
      const data = await res.json();
      offer4Id = data.negotiation._id;
    }

    // TEST 18: Provider cannot withdraw Finder's offer (403 Forbidden)
    {
      const res = await fetch(`${BASE_URL}/negotiations/${offer4Id}/withdraw`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
      });
      const data = await res.json();
      const passed =
        res.status === 403 &&
        (data.message?.toLowerCase().includes('offer creator') ||
          data.message?.toLowerCase().includes('finder'));
      recordResult(
        18,
        'Provider cannot withdraw a Finder offer (403 Forbidden)',
        passed,
        `HTTP ${res.status}: ${data.message}`
      );
    }

    // TEST 19: Finder can withdraw pending offer (status becomes WITHDRAWN)
    {
      const res = await fetch(`${BASE_URL}/negotiations/${offer4Id}/withdraw`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
      });
      const data = await res.json();
      const passed =
        res.status === 200 &&
        data.negotiation?.status === 'WITHDRAWN' &&
        data.negotiation?.history?.slice(-1)[0]?.action === 'WITHDRAW';
      recordResult(
        19,
        'Finder withdraws pending offer (status -> WITHDRAWN)',
        passed,
        `Status: ${data.negotiation?.status}`
      );
    }

    // TEST 20: Finder cannot withdraw already finalized offer (400 Bad Request)
    {
      const res = await fetch(`${BASE_URL}/negotiations/${offer4Id}/withdraw`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
      });
      const data = await res.json();
      const passed = res.status === 400 && data.message?.includes('Cannot withdraw');
      recordResult(
        20,
        'Cannot withdraw an already WITHDRAWN/finalized offer (400 Bad Request)',
        passed,
        `HTTP ${res.status}: ${data.message}`
      );
    }

    // TEST 21: Dynamic Expiry Enforcement - Expired offer cannot be accepted or countered
    let expiredOfferId;
    {
      // Create offer and manually set expiresAt in past
      const pastOffer = new Negotiation({
        listing: listing1._id,
        finder: finder1Id,
        provider: provider1Id,
        originalHourlyRate: 100,
        proposedHourlyRate: 50,
        currency: 'INR',
        startTime: startTimeIso,
        endTime: endTimeIso,
        spotsRequested: 1,
        status: 'PENDING',
        expiresAt: new Date(Date.now() - 3600000), // 1 hour ago
        history: [
          {
            actingUser: finder1Id,
            role: 'FINDER',
            action: 'OFFER',
            amount: 50,
            timestamp: new Date(Date.now() - 7200000),
          },
        ],
      });
      await pastOffer.save();
      expiredOfferId = pastOffer._id.toString();

      // Provider attempts to accept expired offer
      const res = await fetch(`${BASE_URL}/negotiations/${expiredOfferId}/accept`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
      });
      const data = await res.json();
      const passed = res.status === 400 && data.message?.includes('expired');

      // Verify db document status became EXPIRED
      const updatedDoc = await Negotiation.findById(expiredOfferId);
      const isStatusExpired = updatedDoc.status === 'EXPIRED';

      recordResult(
        21,
        'Expired offer cannot be accepted and dynamically transitions to EXPIRED',
        passed && isStatusExpired,
        `HTTP ${res.status}: ${data.message}, DB status: ${updatedDoc.status}`
      );
    }

    console.log('\n--- 5. BOOKING & PAYMENT INTEGRATION TESTS ---');

    // TEST 22: Finder creates booking referencing ACCEPTED negotiation
    let bookedId;
    {
      // createdOffer1Id was ACCEPTED at agreed rate of 70/hr
      // 2 hours * 1 spot = ₹140 total price
      const res = await fetch(`${BASE_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          listingId: listing1._id.toString(),
          startTime: startTimeIso,
          endTime: endTimeIso,
          spotsRequested: 1,
          negotiationId: createdOffer1Id,
        }),
      });
      const data = await res.json();
      bookedId = data.booking?._id;
      const b = data.booking;
      const passed =
        res.status === 201 &&
        b.isNegotiated === true &&
        b.hourlyRateAtBooking === 70 &&
        b.originalListingHourlyRate === 100 &&
        b.totalPrice === 140 &&
        b.negotiation === createdOffer1Id;

      // Verify negotiation document has booking link
      const negDoc = await Negotiation.findById(createdOffer1Id);
      const linked = negDoc.booking?.toString() === bookedId;

      recordResult(
        22,
        'Booking created with ACCEPTED negotiation applies agreed rate and stores snapshot',
        passed && linked,
        `Rate: ₹${b.hourlyRateAtBooking}/hr (original: ₹${b.originalListingHourlyRate}/hr), Total: ₹${b.totalPrice}, Negotiation linked: ${linked}`
      );
    }

    // TEST 23: Original listing hourly rate remains completely unchanged in database
    {
      const freshListing = await ParkingListing.findById(listing1._id);
      const passed = freshListing.hourlyRate === 100;
      recordResult(
        23,
        'Original listing hourly rate remains 100% unchanged in database',
        passed,
        `Listing ID: ${freshListing._id}, hourlyRate: ₹${freshListing.hourlyRate}/hr`
      );
    }

    // TEST 24: Booking creation using unaccepted (REJECTED/WITHDRAWN) negotiation fails (400 Bad Request)
    {
      const res = await fetch(`${BASE_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          listingId: listing1._id.toString(),
          startTime: startTimeIso,
          endTime: endTimeIso,
          spotsRequested: 1,
          negotiationId: offer2Id, // offer2 was REJECTED
        }),
      });
      const data = await res.json();
      const passed = res.status === 400 && data.message?.includes('ACCEPTED');
      recordResult(
        24,
        'Booking creation with unaccepted (REJECTED) negotiation fails (400 Bad Request)',
        passed,
        `HTTP ${res.status}: ${data.message}`
      );
    }

    // TEST 25: Reusing an already booked negotiation fails (400 Bad Request)
    {
      const res = await fetch(`${BASE_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          listingId: listing1._id.toString(),
          startTime: startTimeIso,
          endTime: endTimeIso,
          spotsRequested: 1,
          negotiationId: createdOffer1Id, // already used for bookedId
        }),
      });
      const data = await res.json();
      const passed = res.status === 400 && data.message?.includes('already been used');
      recordResult(
        25,
        'Reusing an already booked negotiation fails (400 Bad Request)',
        passed,
        `HTTP ${res.status}: ${data.message}`
      );
    }

    // TEST 26: Finder cannot use another finder's accepted negotiation (403 Forbidden / 400 Bad Request)
    {
      // offer3Id was accepted by finder1
      const res = await fetch(`${BASE_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder2Token}`,
        },
        body: JSON.stringify({
          listingId: listing1._id.toString(),
          startTime: startTimeIso,
          endTime: endTimeIso,
          spotsRequested: 1,
          negotiationId: offer3Id,
        }),
      });
      const data = await res.json();
      const passed =
        (res.status === 403 || res.status === 400) &&
        (data.message?.toLowerCase().includes('own') ||
          data.message?.toLowerCase().includes('belong'));
      recordResult(
        26,
        'Finder cannot use another user accepted negotiation (403 Forbidden / 400 Bad Request)',
        passed,
        `HTTP ${res.status}: ${data.message}`
      );
    }

    // TEST 27: Mock Payment Gateway uses negotiated totalPrice (₹140)
    {
      // Confirm the booking first so it is eligible for payment
      await Booking.findByIdAndUpdate(bookedId, { status: 'CONFIRMED' });

      // Initiate payment for bookedId
      const res = await fetch(`${BASE_URL}/payments/initiate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          bookingId: bookedId,
          paymentMethod: 'UPI',
        }),
      });
      const data = await res.json();
      const payment = data.payment;
      const passed =
        res.status === 201 &&
        payment &&
        payment.amount === 140 &&
        payment.currency === 'INR' &&
        payment.paymentStatus === 'INITIATED';
      recordResult(
        27,
        'Mock Payment initiation uses negotiated total price (₹140)',
        passed,
        `Payment amount: ₹${payment?.amount}, Currency: ${payment?.currency}, Status: ${payment?.paymentStatus}`
      );
    }

    // TEST 28: Standard booking without negotiation works normally at original listing price (₹100/hr)
    {
      // Different window: day after tomorrow, 3 hours -> 3 * 100 = 300
      const dayAfter = new Date(tomorrow);
      dayAfter.setDate(dayAfter.getDate() + 1);
      const start2 = dayAfter.toISOString();
      const end2Obj = new Date(dayAfter);
      end2Obj.setHours(end2Obj.getHours() + 3);
      const end2 = end2Obj.toISOString();

      const res = await fetch(`${BASE_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          listingId: listing1._id.toString(),
          startTime: start2,
          endTime: end2,
          spotsRequested: 1,
        }),
      });
      const data = await res.json();
      const b = data.booking;
      const passed =
        res.status === 201 &&
        b.isNegotiated === false &&
        b.hourlyRateAtBooking === 100 &&
        b.totalPrice === 300;
      recordResult(
        28,
        'Standard booking without negotiation works normally at original listing price (₹100/hr * 3h = ₹300)',
        passed,
        `isNegotiated: ${b?.isNegotiated}, hourlyRateAtBooking: ₹${b?.hourlyRateAtBooking}, totalPrice: ₹${b?.totalPrice}`
      );
    }

    console.log('\n--- 6. CONCURRENCY & ATOMIC STATE TRANSITION TESTS ---');

    // TEST 29: Concurrent accept requests on the same pending negotiation
    {
      // Create a new pending offer
      const offerRes = await fetch(`${BASE_URL}/negotiations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          listingId: listing1._id.toString(),
          proposedHourlyRate: 75,
          startTime: startTimeIso,
          endTime: endTimeIso,
          spotsRequested: 1,
        }),
      });
      const offerData = await offerRes.json();
      const concurrentNegId = offerData.negotiation._id;

      // Fire 2 simultaneous accept requests
      const [resA, resB] = await Promise.all([
        fetch(`${BASE_URL}/negotiations/${concurrentNegId}/accept`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${provider1Token}`,
          },
          body: JSON.stringify({ message: 'Accept from thread A' }),
        }),
        fetch(`${BASE_URL}/negotiations/${concurrentNegId}/accept`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${provider1Token}`,
          },
          body: JSON.stringify({ message: 'Accept from thread B' }),
        }),
      ]);

      const statusA = resA.status;
      const statusB = resB.status;

      // Exactly one should succeed with 200, the other should be rejected with 400 or 409 (already accepted)
      const oneSucceeded =
        (statusA === 200 && (statusB === 400 || statusB === 409)) ||
        ((statusA === 400 || statusA === 409) && statusB === 200);

      // Verify db document only has ONE accepted entry in history
      const finalDoc = await Negotiation.findById(concurrentNegId);
      const acceptActions = finalDoc.history.filter((h) => h.action === 'ACCEPT');

      const passed = oneSucceeded && acceptActions.length === 1 && finalDoc.status === 'ACCEPTED';
      recordResult(
        29,
        'Concurrent accept requests handle atomic state transition safely without duplicate records',
        passed,
        `Thread A status: ${statusA}, Thread B status: ${statusB}, History accepted entries: ${acceptActions.length}`
      );
    }

    console.log('\n======================================================');
    console.log(`🎉 ALL ${results.length} PHASE 9 TESTS PASSED SUCCESSFULLY!`);
    console.log('======================================================\n');
  } finally {
    // Cleanup server and DB
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    const testUsers = await User.find({ email: /@test-phase9\.com$/i });
    const testUserIds = testUsers.map((u) => u._id);
    await Payment.deleteMany({ finder: { $in: testUserIds } });
    await Booking.deleteMany({
      $or: [{ finder: { $in: testUserIds } }, { provider: { $in: testUserIds } }],
    });
    await Negotiation.deleteMany({
      $or: [{ finder: { $in: testUserIds } }, { provider: { $in: testUserIds } }],
    });
    await ParkingListing.deleteMany({ provider: { $in: testUserIds } });
    await ProviderProfile.deleteMany({ user: { $in: testUserIds } });
    await User.deleteMany({ email: /@test-phase9\.com$/i });
    await mongoose.disconnect();
    console.log('🔌 Test server closed and database disconnected.');
  }
}

runPhase9Tests().catch((err) => {
  console.error('\n❌ FATAL TEST FAILURE IN PHASE 9:');
  console.error(err);
  process.exit(1);
});
