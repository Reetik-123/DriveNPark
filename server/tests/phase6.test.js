import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import app from '../src/app.js';
import User from '../src/models/User.js';
import ProviderProfile from '../src/models/ProviderProfile.js';
import ParkingListing from '../src/models/ParkingListing.js';
import Booking from '../src/models/Booking.js';
import Payment from '../src/models/Payment.js';
import mockPaymentAdapter from '../src/services/mockPayment.adapter.js';

const TEST_PORT = 5005;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}/api`;

async function runPhase6Tests() {
  console.log('\n======================================================');
  console.log('🧪 STARTING PHASE 6: MOCK PAYMENT GATEWAY TEST SUITE');
  console.log('======================================================\n');

  // 1. Connect to MongoDB Atlas
  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: 'drivenpark',
  });
  console.log('✅ Connected to MongoDB Atlas for Phase 6 testing.');

  // Clean previous test records
  const testUsers = await User.find({ email: /@test-phase6\.com$/i });
  const testUserIds = testUsers.map((u) => u._id);
  await Payment.deleteMany({ finder: { $in: testUserIds } });
  await Booking.deleteMany({
    $or: [{ finder: { $in: testUserIds } }, { provider: { $in: testUserIds } }],
  });
  await ParkingListing.deleteMany({ provider: { $in: testUserIds } });
  await ProviderProfile.deleteMany({ user: { $in: testUserIds } });
  await User.deleteMany({ email: /@test-phase6\.com$/i });
  console.log('🧹 Cleaned previous phase 6 test records.\n');

  // 2. Start Test Server on 5005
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

    // Setup Actors:
    // Finder 1
    const finder1Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Frank Finder',
        email: 'finder1@test-phase6.com',
        password,
        role: 'FINDER',
      }),
    });
    const finder1Data = await finder1Res.json();
    const finder1Token = finder1Data.accessToken;
    const finder1Id = finder1Data.user.id || finder1Data.user._id;

    // Finder 2
    const finder2Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Felicia Finder',
        email: 'finder2@test-phase6.com',
        password,
        role: 'FINDER',
      }),
    });
    const finder2Data = await finder2Res.json();
    const finder2Token = finder2Data.accessToken;
    const finder2Id = finder2Data.user.id || finder2Data.user._id;

    // Provider 1
    const provider1Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Peter Provider',
        email: 'provider1@test-phase6.com',
        password,
        role: 'PROVIDER',
      }),
    });
    const provider1Data = await provider1Res.json();
    const provider1Token = provider1Data.accessToken;
    const provider1Id = provider1Data.user.id || provider1Data.user._id;

    // Verified profile
    const profile = new ProviderProfile({
      user: provider1Id,
      phoneNumber: '+919876543210',
      address: '77 Residency Road, Bangalore',
      verificationStatus: 'VERIFIED',
    });
    await profile.save();

    // Approved Listing
    const listing = new ParkingListing({
      provider: provider1Id,
      title: 'Indiranagar Prime Covered Parking',
      description: 'Fully secured covered parking for cars.',
      parkingType: 'COVERED_PARKING',
      vehicleTypes: ['CAR'],
      address: '100 100 Feet Road',
      city: 'bangalore',
      state: 'Karnataka',
      postalCode: '560038',
      location: { coordinates: [77.64, 12.97] },
      totalSpots: 3,
      availableSpots: 3,
      hourlyRate: 75,
      status: 'APPROVED',
    });
    await listing.save();
    const listingId = listing._id.toString();

    // Admin
    const adminUser = new User({
      name: 'Angela Admin',
      email: 'admin@test-phase6.com',
      password,
      role: 'ADMIN',
      isActive: true,
    });
    await adminUser.save();

    const adminLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@test-phase6.com', password }),
    });
    const adminLoginData = await adminLoginRes.json();
    const adminToken = adminLoginData.accessToken;

    // Future dates
    const now = new Date();
    const startTime = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const endTime = new Date(startTime.getTime() + 2 * 60 * 60 * 1000); // 2 hours = 2 * 75 = 150

    // Booking 1: CONFIRMED booking owned by Finder 1 (totalPrice: 150)
    const booking1 = new Booking({
      finder: finder1Id,
      provider: provider1Id,
      listing: listingId,
      startTime,
      endTime,
      spotsRequested: 1,
      hourlyRateAtBooking: 75,
      totalPrice: 150,
      currency: 'INR',
      status: 'CONFIRMED',
      confirmedAt: new Date(),
    });
    await booking1.save();
    const booking1Id = booking1._id.toString();

    // Booking 2: REQUESTED booking (unconfirmed) owned by Finder 1
    const booking2 = new Booking({
      finder: finder1Id,
      provider: provider1Id,
      listing: listingId,
      startTime: new Date(startTime.getTime() + 3 * 60 * 60 * 1000),
      endTime: new Date(startTime.getTime() + 5 * 60 * 60 * 1000),
      spotsRequested: 1,
      hourlyRateAtBooking: 75,
      totalPrice: 150,
      currency: 'INR',
      status: 'REQUESTED',
    });
    await booking2.save();
    const booking2Id = booking2._id.toString();

    let payment1Id = '';

    // ---------------------------------------------------------
    // TEST 1: Finder can initiate payment for their own confirmed booking
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/payments/initiate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          bookingId: booking1Id,
          paymentMethod: 'UPI',
        }),
      });
      const data = await res.json();
      const passed =
        res.status === 201 &&
        data.success === true &&
        Boolean(data.payment?._id) &&
        data.payment.amount === 150 &&
        data.payment.currency === 'INR' &&
        data.payment.paymentStatus === 'INITIATED' &&
        Boolean(data.payment.mockOrderId);

      if (passed) {
        payment1Id = data.payment._id;
      }

      recordResult(
        1,
        'Finder can initiate payment for their own confirmed booking',
        passed,
        `Status: ${res.status}, Payment ID: ${payment1Id}, MockOrderId: ${data.payment?.mockOrderId}`
      );
    }

    // ---------------------------------------------------------
    // TEST 2: Finder cannot pay for another user's booking (403)
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/payments/initiate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder2Token}`, // Finder 2 trying to pay for Finder 1's booking
        },
        body: JSON.stringify({
          bookingId: booking1Id,
          paymentMethod: 'UPI',
        }),
      });
      const data = await res.json();
      const passed = res.status === 403 && data.success === false;

      recordResult(
        2,
        "Finder cannot pay for another user's booking",
        passed,
        `Status: ${res.status}, Message: "${data.message}"`
      );
    }

    // ---------------------------------------------------------
    // TEST 3: Unauthenticated users cannot access payment APIs (401)
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/payments/initiate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: booking1Id,
          paymentMethod: 'UPI',
        }),
      });
      const passed = res.status === 401;

      recordResult(
        3,
        'Unauthenticated users cannot access payment APIs',
        passed,
        `Status: ${res.status} (expected 401)`
      );
    }

    // ---------------------------------------------------------
    // TEST 4: Non-confirmed bookings cannot be paid for (400)
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/payments/initiate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          bookingId: booking2Id, // REQUESTED status
          paymentMethod: 'CARD',
        }),
      });
      const data = await res.json();
      const passed =
        res.status === 400 &&
        data.success === false &&
        data.message.includes('Only CONFIRMED bookings');

      recordResult(
        4,
        'Non-confirmed bookings cannot be paid for',
        passed,
        `Status: ${res.status}, Message: "${data.message}"`
      );
    }

    // ---------------------------------------------------------
    // TEST 5: Backend ignores or rejects client-supplied amount manipulation
    // ---------------------------------------------------------
    {
      // Booking 3 for Finder 2 (confirmed, totalPrice: 300)
      const booking3 = new Booking({
        finder: finder2Id,
        provider: provider1Id,
        listing: listingId,
        startTime,
        endTime: new Date(startTime.getTime() + 4 * 60 * 60 * 1000), // 4 hours * 75 = 300
        spotsRequested: 1,
        hourlyRateAtBooking: 75,
        totalPrice: 300,
        currency: 'INR',
        status: 'CONFIRMED',
        confirmedAt: new Date(),
      });
      await booking3.save();

      // Client maliciously supplies amount: 1 in body
      const res = await fetch(`${BASE_URL}/payments/initiate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder2Token}`,
        },
        body: JSON.stringify({
          bookingId: booking3._id.toString(),
          paymentMethod: 'NETBANKING',
          amount: 1, // Malicious override attempt!
        }),
      });
      const data = await res.json();

      // Backend must strictly ignore client-supplied 1 and use database 300
      const passed =
        res.status === 201 &&
        data.payment.amount === 300;

      recordResult(
        5,
        'Backend ignores or rejects client-supplied amount manipulation',
        passed,
        `Supplied amount: 1, Enforced DB amount: ${data.payment?.amount}`
      );
    }

    // ---------------------------------------------------------
    // TEST 6: Successful mock payment is recorded correctly
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/payments/process`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          paymentId: payment1Id,
          simulationOutcome: 'SUCCESS',
        }),
      });
      const data = await res.json();

      const passed =
        res.status === 200 &&
        data.success === true &&
        data.payment.paymentStatus === 'SUCCESS' &&
        Boolean(data.payment.mockPaymentId) &&
        Boolean(data.payment.transactionId) &&
        data.payment.failureReason === null;

      recordResult(
        6,
        'Successful mock payment is recorded correctly',
        passed,
        `Status: ${data.payment?.paymentStatus}, TxnId: ${data.payment?.transactionId}`
      );
    }

    // ---------------------------------------------------------
    // TEST 7: Failed mock payment is recorded correctly
    // ---------------------------------------------------------
    let failedPaymentId = '';
    {
      // Booking 4 for Finder 1 (confirmed)
      const booking4 = new Booking({
        finder: finder1Id,
        provider: provider1Id,
        listing: listingId,
        startTime: new Date(startTime.getTime() + 6 * 60 * 60 * 1000),
        endTime: new Date(startTime.getTime() + 8 * 60 * 60 * 1000),
        spotsRequested: 1,
        hourlyRateAtBooking: 75,
        totalPrice: 150,
        currency: 'INR',
        status: 'CONFIRMED',
        confirmedAt: new Date(),
      });
      await booking4.save();

      // Initiate payment
      const initRes = await fetch(`${BASE_URL}/payments/initiate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          bookingId: booking4._id.toString(),
          paymentMethod: 'CARD',
        }),
      });
      const initData = await initRes.json();
      failedPaymentId = initData.payment._id;

      // Process with simulationOutcome: 'FAIL'
      const processRes = await fetch(`${BASE_URL}/payments/process`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          paymentId: failedPaymentId,
          simulationOutcome: 'FAIL',
          failureReason: 'Insufficient test bank balance (Simulated Decline)',
        }),
      });
      const processData = await processRes.json();

      const passed =
        processRes.status === 200 &&
        processData.payment.paymentStatus === 'FAILED' &&
        processData.payment.failureReason.includes('Insufficient test bank balance');

      recordResult(
        7,
        'Failed mock payment is recorded correctly',
        passed,
        `Status: ${processData.payment?.paymentStatus}, Reason: "${processData.payment?.failureReason}"`
      );
    }

    // ---------------------------------------------------------
    // TEST 8: Failed payment can be retried
    // ---------------------------------------------------------
    {
      // 8a: Retry endpoint resets status to INITIATED
      const retryRes = await fetch(`${BASE_URL}/payments/${failedPaymentId}/retry`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          paymentMethod: 'UPI',
        }),
      });
      const retryData = await retryRes.json();

      // 8b: Process retried payment with SUCCESS
      const processRes = await fetch(`${BASE_URL}/payments/process`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          paymentId: failedPaymentId,
          simulationOutcome: 'SUCCESS',
        }),
      });
      const processData = await processRes.json();

      const passed =
        retryRes.status === 200 &&
        retryData.payment.paymentStatus === 'INITIATED' &&
        retryData.payment.paymentMethod === 'UPI' &&
        processRes.status === 200 &&
        processData.payment.paymentStatus === 'SUCCESS';

      recordResult(
        8,
        'Failed payment can be retried',
        passed,
        `Reset Status: ${retryData.payment?.paymentStatus}, Final Status: ${processData.payment?.paymentStatus}`
      );
    }

    // ---------------------------------------------------------
    // TEST 9: Duplicate successful payments are prevented
    // ---------------------------------------------------------
    {
      // Booking 1 was already successfully paid in Test 6.
      // Attempting to initiate another payment for Booking 1 must be rejected!
      const res = await fetch(`${BASE_URL}/payments/initiate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          bookingId: booking1Id,
          paymentMethod: 'UPI',
        }),
      });
      const data = await res.json();
      const passed =
        res.status === 400 &&
        data.success === false &&
        data.message.includes('already been successfully paid');

      recordResult(
        9,
        'Duplicate successful payments are prevented',
        passed,
        `Status: ${res.status}, Message: "${data.message}"`
      );
    }

    // ---------------------------------------------------------
    // TEST 10: Duplicate requests are handled safely (Idempotency)
    // ---------------------------------------------------------
    {
      // Booking 5 for Finder 1
      const booking5 = new Booking({
        finder: finder1Id,
        provider: provider1Id,
        listing: listingId,
        startTime: new Date(startTime.getTime() + 10 * 60 * 60 * 1000),
        endTime: new Date(startTime.getTime() + 12 * 60 * 60 * 1000),
        spotsRequested: 1,
        hourlyRateAtBooking: 75,
        totalPrice: 150,
        currency: 'INR',
        status: 'CONFIRMED',
        confirmedAt: new Date(),
      });
      await booking5.save();

      const idempotencyKey = 'unique_idemp_key_12345';

      // First call
      const res1 = await fetch(`${BASE_URL}/payments/initiate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          bookingId: booking5._id.toString(),
          paymentMethod: 'UPI',
          idempotencyKey,
        }),
      });
      const data1 = await res1.json();

      // Second identical call with same idempotencyKey
      const res2 = await fetch(`${BASE_URL}/payments/initiate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          bookingId: booking5._id.toString(),
          paymentMethod: 'UPI',
          idempotencyKey,
        }),
      });
      const data2 = await res2.json();

      const passed =
        res1.status === 201 &&
        (res2.status === 200 || res2.status === 201) &&
        data1.payment._id === data2.payment._id &&
        data1.payment.mockOrderId === data2.payment.mockOrderId;

      recordResult(
        10,
        'Duplicate requests are handled safely (idempotency)',
        passed,
        `Req 1 ID: ${data1.payment?._id}, Req 2 ID: ${data2.payment?._id} (Identical payment returned)`
      );
    }

    // ---------------------------------------------------------
    // TEST 11: Finder cannot access admin payment APIs (403)
    // ---------------------------------------------------------
    {
      const resAll = await fetch(`${BASE_URL}/admin/payments`, {
        headers: { Authorization: `Bearer ${finder1Token}` },
      });
      const resRefund = await fetch(`${BASE_URL}/admin/payments/${payment1Id}/refund`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${finder1Token}` },
      });

      const passed = resAll.status === 403 && resRefund.status === 403;

      recordResult(
        11,
        'Finder cannot access admin payment APIs',
        passed,
        `GET all: ${resAll.status} (expected 403), POST refund: ${resRefund.status} (expected 403)`
      );
    }

    // ---------------------------------------------------------
    // TEST 12: Admin can view payment records (200)
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/admin/payments`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      const passed =
        res.status === 200 &&
        data.success === true &&
        Array.isArray(data.payments) &&
        data.payments.length > 0;

      recordResult(
        12,
        'Admin can view payment records',
        passed,
        `Status: ${res.status}, Payments count: ${data.payments?.length}`
      );
    }

    // ---------------------------------------------------------
    // TEST 13: Admin can initiate a mock refund (200)
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/admin/payments/${payment1Id}/refund`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          reason: 'Customer requested cancellation prior to arrival window.',
        }),
      });
      const data = await res.json();

      const passed =
        res.status === 200 &&
        data.success === true &&
        data.payment.paymentStatus === 'REFUNDED' &&
        Boolean(data.payment.refundDetails?.refundId) &&
        data.payment.refundDetails.amount === 150 &&
        data.payment.refundDetails.reason.includes('cancellation');

      recordResult(
        13,
        'Admin can initiate a mock refund',
        passed,
        `Status: ${data.payment?.paymentStatus}, Refund ID: ${data.payment?.refundDetails?.refundId}`
      );
    }

    // ---------------------------------------------------------
    // TEST 14: Unauthorized users cannot initiate refunds (403)
    // ---------------------------------------------------------
    {
      // Provider 1 attempting refund
      const res = await fetch(`${BASE_URL}/admin/payments/${payment1Id}/refund`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({ reason: 'Provider attempted refund' }),
      });
      const passed = res.status === 403;

      recordResult(
        14,
        'Unauthorized users cannot initiate refunds',
        passed,
        `Status: ${res.status} (expected 403)`
      );
    }

    // ---------------------------------------------------------
    // TEST 15: Refunded payments cannot be refunded again (400)
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/admin/payments/${payment1Id}/refund`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ reason: 'Double refund attempt' }),
      });
      const data = await res.json();

      const passed =
        res.status === 400 &&
        data.success === false &&
        data.message.includes('already been refunded');

      recordResult(
        15,
        'Refunded payments cannot be refunded again',
        passed,
        `Status: ${res.status}, Message: "${data.message}"`
      );
    }

    // ---------------------------------------------------------
    // TEST 16: Payment history respects user ownership
    // ---------------------------------------------------------
    {
      // Finder 1 history
      const res1 = await fetch(`${BASE_URL}/payments/my`, {
        headers: { Authorization: `Bearer ${finder1Token}` },
      });
      const data1 = await res1.json();

      // Finder 2 history
      const res2 = await fetch(`${BASE_URL}/payments/my`, {
        headers: { Authorization: `Bearer ${finder2Token}` },
      });
      const data2 = await res2.json();

      const allFinder1Own = data1.payments.every(
        (p) => p.finder.toString() === finder1Id.toString()
      );
      const allFinder2Own = data2.payments.every(
        (p) => p.finder.toString() === finder2Id.toString()
      );

      const passed =
        res1.status === 200 &&
        res2.status === 200 &&
        allFinder1Own &&
        allFinder2Own;

      recordResult(
        16,
        'Payment history respects user ownership',
        passed,
        `Finder 1 payments: ${data1.payments?.length} (all owned: ${allFinder1Own}), Finder 2 payments: ${data2.payments?.length} (all owned: ${allFinder2Own})`
      );
    }

    // ---------------------------------------------------------
    // TEST 17: Mock simulation is disabled when environment is not explicitly configured for it
    // ---------------------------------------------------------
    {
      // Create a fresh booking and initiate a payment to test mock disablement
      const test17Booking = new Booking({
        finder: finder1Id,
        provider: provider1Id,
        listing: listingId,
        startTime: new Date(now.getTime() + 90 * 60 * 60 * 1000),
        endTime: new Date(now.getTime() + 92 * 60 * 60 * 1000),
        spotsRequested: 1,
        hourlyRateAtBooking: 75,
        totalPrice: 150,
        currency: 'INR',
        status: 'CONFIRMED',
      });
      await test17Booking.save();

      const initRes = await fetch(`${BASE_URL}/payments/initiate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          bookingId: test17Booking._id.toString(),
          paymentMethod: 'UPI',
        }),
      });
      const initData = await initRes.json();
      const test17PaymentId = initData.payment._id;

      // Temporarily override mock adapter state to simulate production without mock permission
      mockPaymentAdapter.setMockAllowedOverride(false);

      const res = await fetch(`${BASE_URL}/payments/process`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          paymentId: test17PaymentId,
          simulationOutcome: 'SUCCESS',
        }),
      });
      const data = await res.json();

      const passed =
        res.status === 403 &&
        data.success === false &&
        data.message.includes('Mock payment simulation is disabled');

      // Reset mock override
      mockPaymentAdapter.setMockAllowedOverride(null);

      recordResult(
        17,
        'Mock simulation is disabled when environment is not explicitly configured for it',
        passed,
        `Status: ${res.status}, Message: "${data.message}"`
      );
    }

    // ---------------------------------------------------------
    // TEST 18 (AUDIT): Idempotency key conflict when reusing key with different parameters (409)
    // ---------------------------------------------------------
    {
      // Create a confirmed booking for test 18
      const test18Booking = new Booking({
        finder: finder1Id,
        provider: provider1Id,
        listing: listingId,
        startTime: new Date(now.getTime() + 100 * 60 * 60 * 1000),
        endTime: new Date(now.getTime() + 102 * 60 * 60 * 1000),
        spotsRequested: 1,
        hourlyRateAtBooking: 75,
        totalPrice: 150,
        currency: 'INR',
        status: 'CONFIRMED',
        confirmedAt: new Date(),
      });
      await test18Booking.save();

      const idemKey = `test_conflict_${Date.now()}`;
      // Request 1 with method UPI
      const res1 = await fetch(`${BASE_URL}/payments/initiate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
          'X-Idempotency-Key': idemKey,
        },
        body: JSON.stringify({
          bookingId: test18Booking._id.toString(),
          paymentMethod: 'UPI',
        }),
      });

      // Request 2 with same key but different payment method (CARD)
      const res2 = await fetch(`${BASE_URL}/payments/initiate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
          'X-Idempotency-Key': idemKey,
        },
        body: JSON.stringify({
          bookingId: test18Booking._id.toString(),
          paymentMethod: 'CARD',
        }),
      });
      const data2 = await res2.json();

      const passed =
        res1.status === 201 &&
        res2.status === 409 &&
        data2.message.includes('Idempotency conflict');

      recordResult(
        18,
        'Idempotency conflict is rejected when key is reused with different parameters',
        passed,
        `Status: ${res2.status}, Message: "${data2.message}"`
      );
    }

    // ---------------------------------------------------------
    // TEST 19 (AUDIT): Booking with REFUNDED payment cannot be paid for or retried
    // ---------------------------------------------------------
    {
      // booking1Id was refunded in Test 13
      const res = await fetch(`${BASE_URL}/payments/initiate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          bookingId: booking1Id,
          paymentMethod: 'UPI',
        }),
      });
      const data = await res.json();

      const passed =
        res.status === 400 &&
        data.success === false &&
        data.message.includes('refunded');

      recordResult(
        19,
        'Re-payment for refunded bookings is strictly prohibited',
        passed,
        `Status: ${res.status}, Message: "${data.message}"`
      );
    }

    // ---------------------------------------------------------
    // TEST 20 (AUDIT): Concurrent refund attempts on the same payment cannot cause double refunds
    // ---------------------------------------------------------
    {
      // Create and pay a fresh booking for finder1 to test concurrent refunds
      const concurrentBooking = new Booking({
        finder: finder1Id,
        provider: provider1Id,
        listing: listingId,
        startTime: new Date(now.getTime() + 120 * 60 * 60 * 1000),
        endTime: new Date(now.getTime() + 122 * 60 * 60 * 1000),
        spotsRequested: 1,
        hourlyRateAtBooking: 75,
        totalPrice: 150,
        currency: 'INR',
        status: 'CONFIRMED',
      });
      await concurrentBooking.save();

      const initRes = await fetch(`${BASE_URL}/payments/initiate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          bookingId: concurrentBooking._id.toString(),
          paymentMethod: 'UPI',
        }),
      });
      const initData = await initRes.json();

      const payRes = await fetch(`${BASE_URL}/payments/process`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          paymentId: initData.payment._id,
          simulationOutcome: 'SUCCESS',
        }),
      });
      const payData = await payRes.json();
      const testPaymentId = payData.payment._id;

      // Fire 2 concurrent refund requests simultaneously
      const [refundRes1, refundRes2] = await Promise.all([
        fetch(`${BASE_URL}/admin/payments/${testPaymentId}/refund`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ reason: 'Concurrent refund 1' }),
        }),
        fetch(`${BASE_URL}/admin/payments/${testPaymentId}/refund`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ reason: 'Concurrent refund 2' }),
        }),
      ]);

      const statuses = [refundRes1.status, refundRes2.status].sort();
      // Exactly one must succeed (200) and one must be rejected (400)
      const passed = statuses[0] === 200 && statuses[1] === 400;

      recordResult(
        20,
        'Concurrent refund attempts on the same payment cannot cause double refunds',
        passed,
        `Refund 1 status: ${refundRes1.status}, Refund 2 status: ${refundRes2.status}`
      );
    }

    // Clean up test data
    const usersToDelete = await User.find({ email: /@test-phase6\.com$/i });
    const idsToDelete = usersToDelete.map((u) => u._id);
    await Payment.deleteMany({ finder: { $in: idsToDelete } });
    await Booking.deleteMany({
      $or: [{ finder: { $in: idsToDelete } }, { provider: { $in: idsToDelete } }],
    });
    await ParkingListing.deleteMany({ provider: { $in: idsToDelete } });
    await ProviderProfile.deleteMany({ user: { $in: idsToDelete } });
    await User.deleteMany({ email: /@test-phase6\.com$/i });
    console.log('\n🧹 Phase 6 test records cleaned up successfully.');

  } catch (error) {
    console.error('\n❌ Unhandled test runner error:', error);
  } finally {
    server.close();
    await mongoose.disconnect();
    console.log('🏁 Test server and DB connection closed.\n');
  }

  // Summary
  const allPassed = results.length === 20 && results.every((r) => r.passed);
  console.log('======================================================');
  console.log(`📊 FINAL RESULT: ${results.filter((r) => r.passed).length}/${results.length} TESTS PASSED`);
  console.log('======================================================\n');

  if (!allPassed) {
    process.exit(1);
  }
}

runPhase6Tests();
