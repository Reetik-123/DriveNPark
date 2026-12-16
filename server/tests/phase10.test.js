import dotenv from 'dotenv';
dotenv.config();

import http from 'http';
import mongoose from 'mongoose';
import { io as ClientIO } from 'socket.io-client';
import app from '../src/app.js';
import { initSocket, closeSocket, emitToUser, getIO } from '../src/services/socket.service.js';
import User from '../src/models/User.js';
import ProviderProfile from '../src/models/ProviderProfile.js';
import ParkingListing from '../src/models/ParkingListing.js';
import Booking from '../src/models/Booking.js';
import Negotiation from '../src/models/Negotiation.js';
import Notification from '../src/models/Notification.js';

const TEST_PORT = 5010;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}/api`;
const SOCKET_URL = `http://127.0.0.1:${TEST_PORT}`;

async function runPhase10Tests() {
  console.log('\n======================================================');
  console.log('🧪 STARTING PHASE 10: REALTIME & SOCKET.IO TEST SUITE');
  console.log('======================================================\n');

  // 1. Connect to MongoDB Atlas
  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: 'drivenpark',
  });
  console.log('✅ Connected to MongoDB Atlas for Phase 10 testing.');

  // Clean previous test records
  const testUsers = await User.find({ email: /@test-phase10\.com$/i });
  const testUserIds = testUsers.map((u) => u._id);
  await Notification.deleteMany({ recipient: { $in: testUserIds } });
  await Negotiation.deleteMany({
    $or: [{ finder: { $in: testUserIds } }, { provider: { $in: testUserIds } }],
  });
  await Booking.deleteMany({
    $or: [{ finder: { $in: testUserIds } }, { provider: { $in: testUserIds } }],
  });
  await ParkingListing.deleteMany({ provider: { $in: testUserIds } });
  await ProviderProfile.deleteMany({ user: { $in: testUserIds } });
  await User.deleteMany({ email: /@test-phase10\.com$/i });
  console.log('🧹 Cleaned previous phase 10 test records.\n');

  // 2. Start HTTP Server & Initialize Socket.IO on 5010
  const httpServer = http.createServer(app);
  initSocket(httpServer);
  await new Promise((resolve) => httpServer.listen(TEST_PORT, '127.0.0.1', resolve));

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

  const clientSockets = [];
  const createClientSocket = (token) => {
    const s = ClientIO(SOCKET_URL, {
      auth: token ? { token } : {},
      transports: ['websocket'],
      forceNew: true,
      reconnection: false,
    });
    clientSockets.push(s);
    return s;
  };

  try {
    const password = 'Password123!';

    // Setup Actors:
    // Finder 1
    const finder1Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Fiona Finder',
        email: 'fiona.finder@test-phase10.com',
        password,
        role: 'FINDER',
      }),
    });
    const finder1Data = await finder1Res.json();
    const finder1Token = finder1Data.accessToken;
    const finder1Id = finder1Data.user.id || finder1Data.user._id;

    // Finder 2 (independent finder)
    const finder2Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Felix Finder',
        email: 'felix.finder@test-phase10.com',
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
        name: 'Percy Provider',
        email: 'percy.provider@test-phase10.com',
        password,
        role: 'PROVIDER',
      }),
    });
    const provider1Data = await provider1Res.json();
    const provider1Token = provider1Data.accessToken;
    const provider1Id = provider1Data.user.id || provider1Data.user._id;

    // Verified profile for Provider 1
    const profile1 = new ProviderProfile({
      user: provider1Id,
      phoneNumber: '+919222233333',
      address: '100 Indiranagar, Bangalore',
      verificationStatus: 'VERIFIED',
    });
    await profile1.save();

    // Approved Listing 1 owned by Provider 1
    const listing1 = new ParkingListing({
      provider: provider1Id,
      title: 'Indiranagar Realtime Spot',
      description: 'CCTV monitored parking bay with realtime sensors.',
      parkingType: 'COVERED_PARKING',
      vehicleTypes: ['CAR'],
      address: '12 100 Feet Road',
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

    // Deactivated User
    const deactivatedUser = new User({
      name: 'Deactivated Dan',
      email: 'deactivated.dan@test-phase10.com',
      password: 'HashedPassword123!',
      role: 'FINDER',
      isActive: false,
    });
    await deactivatedUser.save();
    // Generate valid JWT signed with secret but user is deactivated
    const jwt = (await import('jsonwebtoken')).default;
    const deactivatedToken = jwt.sign(
      { id: deactivatedUser._id, role: deactivatedUser.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    // Common future booking window (tomorrow, 2 hours)
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(10, 0, 0, 0);
    const startTimeIso = tomorrow.toISOString();

    const endTime = new Date(tomorrow);
    endTime.setHours(12, 0, 0, 0);
    const endTimeIso = endTime.toISOString();

    console.log('--- 1. SOCKET.IO AUTHENTICATION & ROOM SECURITY TESTS ---');

    // TEST 1: Authenticated socket connection succeeds with valid JWT
    let finder1Socket;
    {
      const socket = createClientSocket(finder1Token);
      const connected = await new Promise((resolve) => {
        socket.on('connect', () => resolve(true));
        socket.on('connect_error', () => resolve(false));
      });
      finder1Socket = socket;
      recordResult(
        1,
        'Socket connection succeeds with valid JWT access token',
        connected,
        `Socket ID: ${socket.id}, Connected: ${socket.connected}`
      );
    }

    // TEST 2: Socket connection rejected without token (unauthenticated)
    {
      const socket = createClientSocket(null);
      const err = await new Promise((resolve) => {
        socket.on('connect', () => resolve(null));
        socket.on('connect_error', (e) => resolve(e));
      });
      const passed = Boolean(err) && err.message?.includes('Missing access token');
      recordResult(
        2,
        'Unauthenticated connection without token is rejected',
        passed,
        `Rejection: ${err?.message}`
      );
    }

    // TEST 3: Socket connection rejected with invalid/tampered token
    {
      const socket = createClientSocket('invalid.tampered.token.xyz');
      const err = await new Promise((resolve) => {
        socket.on('connect', () => resolve(null));
        socket.on('connect_error', (e) => resolve(e));
      });
      const passed = Boolean(err) && err.message?.includes('Authentication error');
      recordResult(
        3,
        'Connection with invalid JWT signature is rejected',
        passed,
        `Rejection: ${err?.message}`
      );
    }

    // TEST 4: Deactivated user connection rejected
    {
      const socket = createClientSocket(deactivatedToken);
      const err = await new Promise((resolve) => {
        socket.on('connect', () => resolve(null));
        socket.on('connect_error', (e) => resolve(e));
      });
      const passed = Boolean(err) && err.message?.includes('deactivated');
      recordResult(
        4,
        'Deactivated user connection is rejected',
        passed,
        `Rejection: ${err?.message}`
      );
    }

    // TEST 5: Automatic private user room assignment
    {
      const ioInstance = getIO();
      const userRoom = `user:${finder1Id}`;
      const room = ioInstance.sockets.adapter.rooms.get(userRoom);
      const hasSocket = room && room.has(finder1Socket.id);
      recordResult(
        5,
        'Socket automatically joins private user room (user:${userId})',
        Boolean(hasSocket),
        `Room: ${userRoom}, Sockets in room: ${room ? room.size : 0}`
      );
    }

    // TEST 6: Client cannot join unauthorized user rooms
    {
      const foreignRoom = `user:${provider1Id}`;
      const response = await new Promise((resolve) => {
        finder1Socket.emit('join_room', foreignRoom, (res) => resolve(res));
        // Fallback timeout in case callback not called
        setTimeout(() => resolve({ success: false, timeout: true }), 1000);
      });
      const passed = response && response.success === false;
      recordResult(
        6,
        'Unauthorized client attempt to join another user room is rejected',
        passed,
        `Response: ${JSON.stringify(response)}`
      );
    }

    // TEST 7: Direct emitToUser delivers event to target user room
    {
      const testPromise = new Promise((resolve) => {
        finder1Socket.once('test:ping', (data) => resolve(data));
      });
      emitToUser(finder1Id, 'test:ping', { hello: 'world' });
      const received = await Promise.race([
        testPromise,
        new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout waiting for ping')), 2000)),
      ]);
      const passed = received && received.hello === 'world';
      recordResult(
        7,
        'emitToUser successfully delivers event to user private room',
        passed,
        `Received: ${JSON.stringify(received)}`
      );
    }

    // Connect Provider 1 socket for cross-user isolation tests
    let provider1Socket;
    {
      const socket = createClientSocket(provider1Token);
      await new Promise((resolve) => {
        socket.on('connect', () => resolve(true));
      });
      provider1Socket = socket;
    }

    // TEST 8: Cross-user isolation (User 2 does NOT receive events sent to User 1)
    {
      let providerReceived = false;
      const listener = () => {
        providerReceived = true;
      };
      provider1Socket.on('test:secret', listener);

      // Emit secret exclusively to Finder 1
      emitToUser(finder1Id, 'test:secret', { secret: 'finder1-only' });
      await new Promise((resolve) => setTimeout(resolve, 300));

      provider1Socket.off('test:secret', listener);
      const passed = !providerReceived;
      recordResult(
        8,
        'Cross-user room isolation prevents event leakage between users',
        passed,
        `Provider 1 received: ${providerReceived} (expected: false)`
      );
    }

    console.log('\n--- 2. NOTIFICATION MODEL & REST API TESTS ---');

    // TEST 9: Notification model schema validation
    {
      let errorThrown = false;
      try {
        const invalidNotif = new Notification({
          recipient: finder1Id,
          type: 'INVALID_UNKNOWN_TYPE',
          title: 'Test',
          message: 'Test message',
        });
        await invalidNotif.validate();
      } catch (err) {
        errorThrown = true;
      }
      recordResult(
        9,
        'Notification model enforces strict type enumeration',
        errorThrown,
        'Invalid type rejected by Mongoose schema'
      );
    }

    // Seed test notifications for Finder 1
    const seedNotif1 = new Notification({
      recipient: finder1Id,
      type: 'SYSTEM',
      title: 'Welcome to DriveNPark',
      message: 'Your account is fully activated.',
      isRead: false,
    });
    await seedNotif1.save();

    const seedNotif2 = new Notification({
      recipient: finder1Id,
      type: 'BOOKING_CONFIRMED',
      title: 'Seed Booking Confirmed',
      message: 'Spot #3 reserved successfully.',
      isRead: false,
    });
    await seedNotif2.save();

    // TEST 10: GET /api/notifications returns user notifications in descending order
    {
      const res = await fetch(`${BASE_URL}/notifications?limit=10`, {
        headers: { Authorization: `Bearer ${finder1Token}` },
      });
      const data = await res.json();
      const notifs = data.notifications || [];
      const isDescending =
        notifs.length >= 2 &&
        new Date(notifs[0].createdAt).getTime() >= new Date(notifs[1].createdAt).getTime();
      const passed = res.status === 200 && data.success && notifs.length >= 2 && isDescending;
      recordResult(
        10,
        'GET /api/notifications returns paginated notifications in descending order',
        passed,
        `Count: ${notifs.length}, Descending: ${isDescending}`
      );
    }

    // TEST 11: Cross-user notification isolation (User 2 cannot see User 1 notifications)
    {
      const res = await fetch(`${BASE_URL}/notifications`, {
        headers: { Authorization: `Bearer ${finder2Token}` },
      });
      const data = await res.json();
      const passed = res.status === 200 && data.notifications?.length === 0;
      recordResult(
        11,
        'User 2 cannot view User 1 notifications via GET /api/notifications',
        passed,
        `User 2 notifications count: ${data.notifications?.length || 0}`
      );
    }

    // TEST 12: GET /api/notifications/unread-count returns accurate count
    {
      const res = await fetch(`${BASE_URL}/notifications/unread-count`, {
        headers: { Authorization: `Bearer ${finder1Token}` },
      });
      const data = await res.json();
      const passed = res.status === 200 && data.unreadCount >= 2;
      recordResult(
        12,
        'GET /api/notifications/unread-count returns accurate unread count',
        passed,
        `Unread count: ${data.unreadCount}`
      );
    }

    // TEST 13: PATCH /api/notifications/:id/read marks single notification as read & emits event
    {
      const readEventPromise = new Promise((resolve) => {
        finder1Socket.once('notification:read', (d) => resolve(d));
      });

      const res = await fetch(`${BASE_URL}/notifications/${seedNotif1._id}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${finder1Token}` },
      });
      const data = await res.json();
      const socketPayload = await Promise.race([
        readEventPromise,
        new Promise((resolve) => setTimeout(() => resolve(null), 1500)),
      ]);

      const passed =
        res.status === 200 &&
        data.notification?.isRead === true &&
        Boolean(data.notification?.readAt) &&
        socketPayload?.notificationId === seedNotif1._id.toString();

      recordResult(
        13,
        'PATCH /api/notifications/:id/read marks notification as read and emits realtime event',
        passed,
        `isRead: ${data.notification?.isRead}, Socket received: ${Boolean(socketPayload)}`
      );
    }

    // TEST 14: User cannot mark another user's notification as read (403 Forbidden)
    {
      const res = await fetch(`${BASE_URL}/notifications/${seedNotif2._id}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${finder2Token}` }, // Finder 2 trying to read Finder 1 notif
      });
      const data = await res.json();
      const passed = res.status === 403 && data.message?.includes('do not own');
      recordResult(
        14,
        'User cannot mark another user notification as read (403 Forbidden)',
        passed,
        `HTTP ${res.status}: ${data.message}`
      );
    }

    // TEST 15: PATCH /api/notifications/read-all marks all notifications as read & emits event
    {
      const allReadPromise = new Promise((resolve) => {
        finder1Socket.once('notification:all_read', (d) => resolve(d));
      });

      const res = await fetch(`${BASE_URL}/notifications/read-all`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${finder1Token}` },
      });
      const data = await res.json();
      const socketPayload = await Promise.race([
        allReadPromise,
        new Promise((resolve) => setTimeout(() => resolve(null), 1500)),
      ]);

      // Check unread count is now 0
      const countRes = await fetch(`${BASE_URL}/notifications/unread-count`, {
        headers: { Authorization: `Bearer ${finder1Token}` },
      });
      const countData = await countRes.json();

      const passed =
        res.status === 200 &&
        data.success &&
        countData.unreadCount === 0 &&
        socketPayload !== null;

      recordResult(
        15,
        'PATCH /api/notifications/read-all marks all notifications read and resets unread count to 0',
        passed,
        `Modified: ${data.modifiedCount}, Unread count: ${countData.unreadCount}, Realtime event: ${Boolean(socketPayload)}`
      );
    }

    console.log('\n--- 3. BOOKING REALTIME NOTIFICATION TESTS ---');

    // TEST 16: New Booking Request notifies Provider in realtime and creates DB notification
    let createdBookingId;
    {
      const notifPromise = new Promise((resolve) => {
        provider1Socket.once('notification:new', (d) => resolve(d));
      });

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
        }),
      });
      const data = await res.json();
      createdBookingId = data.booking?._id;

      const receivedNotif = await Promise.race([
        notifPromise,
        new Promise((resolve) => setTimeout(() => resolve(null), 2000)),
      ]);

      // Verify notification in DB for Provider 1
      const dbNotif = await Notification.findOne({
        recipient: provider1Id,
        type: 'BOOKING_REQUESTED',
        relatedBooking: createdBookingId,
      });

      const passed =
        res.status === 201 &&
        Boolean(createdBookingId) &&
        Boolean(receivedNotif) &&
        receivedNotif.notification?.type === 'BOOKING_REQUESTED' &&
        Boolean(dbNotif);

      recordResult(
        16,
        'Booking creation triggers persistent notification and realtime socket event to Provider',
        passed,
        `Realtime received: ${Boolean(receivedNotif)}, Type: ${receivedNotif?.notification?.type}, DB record: ${Boolean(dbNotif)}`
      );
    }

    // TEST 17: Provider confirms booking -> Finder receives BOOKING_CONFIRMED notification
    {
      const notifPromise = new Promise((resolve) => {
        finder1Socket.once('notification:new', (d) => resolve(d));
      });

      const res = await fetch(`${BASE_URL}/provider/bookings/${createdBookingId}/accept`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({ providerResponse: 'Welcome to DriveNPark!' }),
      });
      const data = await res.json();

      const receivedNotif = await Promise.race([
        notifPromise,
        new Promise((resolve) => setTimeout(() => resolve(null), 2000)),
      ]);

      const dbNotif = await Notification.findOne({
        recipient: finder1Id,
        type: 'BOOKING_CONFIRMED',
        relatedBooking: createdBookingId,
      });

      const passed =
        res.status === 200 &&
        Boolean(receivedNotif) &&
        receivedNotif.notification?.type === 'BOOKING_CONFIRMED' &&
        Boolean(dbNotif);

      recordResult(
        17,
        'Provider accepts booking -> Finder receives BOOKING_CONFIRMED realtime event and DB record',
        passed,
        `Type: ${receivedNotif?.notification?.type}, DB record ID: ${dbNotif?._id}`
      );
    }

    // TEST 18: Booking cancellation -> Provider receives BOOKING_CANCELLED notification
    {
      const notifPromise = new Promise((resolve) => {
        provider1Socket.once('notification:new', (d) => resolve(d));
      });

      const res = await fetch(`${BASE_URL}/bookings/${createdBookingId}/cancel`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({ cancellationReason: 'Change of plans' }),
      });
      const data = await res.json();

      const receivedNotif = await Promise.race([
        notifPromise,
        new Promise((resolve) => setTimeout(() => resolve(null), 2000)),
      ]);

      const dbNotif = await Notification.findOne({
        recipient: provider1Id,
        type: 'BOOKING_CANCELLED',
        relatedBooking: createdBookingId,
      });

      const passed =
        res.status === 200 &&
        Boolean(receivedNotif) &&
        receivedNotif.notification?.type === 'BOOKING_CANCELLED' &&
        Boolean(dbNotif);

      recordResult(
        18,
        'Finder cancels booking -> Provider receives BOOKING_CANCELLED realtime event and DB record',
        passed,
        `Type: ${receivedNotif?.notification?.type}, DB record ID: ${dbNotif?._id}`
      );
    }

    // Create a 2nd booking to test Provider Rejection
    let booking2Id;
    {
      const res = await fetch(`${BASE_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({
          listingId: listing1._id.toString(),
          startTime: new Date(tomorrow.getTime() + 4 * 3600000).toISOString(),
          endTime: new Date(tomorrow.getTime() + 6 * 3600000).toISOString(),
          spotsRequested: 1,
        }),
      });
      const data = await res.json();
      booking2Id = data.booking._id;
    }

    // TEST 19: Provider rejects booking -> Finder receives BOOKING_REJECTED notification
    {
      const notifPromise = new Promise((resolve) => {
        finder1Socket.once('notification:new', (d) => resolve(d));
      });

      const res = await fetch(`${BASE_URL}/provider/bookings/${booking2Id}/reject`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({ providerResponse: 'Maintenance scheduled during that window' }),
      });
      const data = await res.json();

      const receivedNotif = await Promise.race([
        notifPromise,
        new Promise((resolve) => setTimeout(() => resolve(null), 2000)),
      ]);

      const dbNotif = await Notification.findOne({
        recipient: finder1Id,
        type: 'BOOKING_REJECTED',
        relatedBooking: booking2Id,
      });

      const passed =
        res.status === 200 &&
        Boolean(receivedNotif) &&
        receivedNotif.notification?.type === 'BOOKING_REJECTED' &&
        Boolean(dbNotif);

      recordResult(
        19,
        'Provider rejects booking -> Finder receives BOOKING_REJECTED realtime event and DB record',
        passed,
        `Type: ${receivedNotif?.notification?.type}, DB record ID: ${dbNotif?._id}`
      );
    }

    console.log('\n--- 4. NEGOTIATION REALTIME NOTIFICATION TESTS ---');

    // TEST 20: Price Offer creation -> Provider receives NEGOTIATION_OFFER notification
    let offerId;
    {
      const notifPromise = new Promise((resolve) => {
        provider1Socket.once('notification:new', (d) => resolve(d));
      });

      const res = await fetch(`${BASE_URL}/negotiations`, {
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
          message: 'Can you do ₹75/hr?',
        }),
      });
      const data = await res.json();
      offerId = data.negotiation?._id;

      const receivedNotif = await Promise.race([
        notifPromise,
        new Promise((resolve) => setTimeout(() => resolve(null), 2000)),
      ]);

      const dbNotif = await Notification.findOne({
        recipient: provider1Id,
        type: 'NEGOTIATION_OFFER',
        relatedNegotiation: offerId,
      });

      const passed =
        res.status === 201 &&
        Boolean(offerId) &&
        Boolean(receivedNotif) &&
        receivedNotif.notification?.type === 'NEGOTIATION_OFFER' &&
        Boolean(dbNotif);

      recordResult(
        20,
        'Finder submits price offer -> Provider receives NEGOTIATION_OFFER realtime event and DB record',
        passed,
        `Type: ${receivedNotif?.notification?.type}, DB record ID: ${dbNotif?._id}`
      );
    }

    // TEST 21: Provider counteroffers -> Finder receives NEGOTIATION_COUNTER notification
    {
      const notifPromise = new Promise((resolve) => {
        finder1Socket.once('notification:new', (d) => resolve(d));
      });

      const res = await fetch(`${BASE_URL}/negotiations/${offerId}/counter`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({
          proposedHourlyRate: 85,
          message: 'Best I can do is ₹85/hr',
        }),
      });
      const data = await res.json();

      const receivedNotif = await Promise.race([
        notifPromise,
        new Promise((resolve) => setTimeout(() => resolve(null), 2000)),
      ]);

      const dbNotif = await Notification.findOne({
        recipient: finder1Id,
        type: 'NEGOTIATION_COUNTER',
        relatedNegotiation: offerId,
      });

      const passed =
        res.status === 200 &&
        Boolean(receivedNotif) &&
        receivedNotif.notification?.type === 'NEGOTIATION_COUNTER' &&
        Boolean(dbNotif);

      recordResult(
        21,
        'Provider submits counteroffer -> Finder receives NEGOTIATION_COUNTER realtime event and DB record',
        passed,
        `Type: ${receivedNotif?.notification?.type}, DB record ID: ${dbNotif?._id}`
      );
    }

    // TEST 22: Finder accepts counteroffer -> Provider receives NEGOTIATION_ACCEPTED notification
    {
      const notifPromise = new Promise((resolve) => {
        provider1Socket.once('notification:new', (d) => resolve(d));
      });

      const res = await fetch(`${BASE_URL}/negotiations/${offerId}/accept`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
        body: JSON.stringify({ message: 'Agreed at ₹85/hr' }),
      });
      const data = await res.json();

      const receivedNotif = await Promise.race([
        notifPromise,
        new Promise((resolve) => setTimeout(() => resolve(null), 2000)),
      ]);

      const dbNotif = await Notification.findOne({
        recipient: provider1Id,
        type: 'NEGOTIATION_ACCEPTED',
        relatedNegotiation: offerId,
      });

      const passed =
        res.status === 200 &&
        Boolean(receivedNotif) &&
        receivedNotif.notification?.type === 'NEGOTIATION_ACCEPTED' &&
        Boolean(dbNotif);

      recordResult(
        22,
        'Finder accepts counteroffer -> Provider receives NEGOTIATION_ACCEPTED realtime event and DB record',
        passed,
        `Type: ${receivedNotif?.notification?.type}, DB record ID: ${dbNotif?._id}`
      );
    }

    // Create another offer to test Rejection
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
        }),
      });
      const data = await res.json();
      offer2Id = data.negotiation._id;
    }

    // TEST 23: Provider rejects offer -> Finder receives NEGOTIATION_REJECTED notification
    {
      const notifPromise = new Promise((resolve) => {
        finder1Socket.once('notification:new', (d) => resolve(d));
      });

      const res = await fetch(`${BASE_URL}/negotiations/${offer2Id}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider1Token}`,
        },
        body: JSON.stringify({ reason: 'Rate too low for prime location' }),
      });
      const data = await res.json();

      const receivedNotif = await Promise.race([
        notifPromise,
        new Promise((resolve) => setTimeout(() => resolve(null), 2000)),
      ]);

      const dbNotif = await Notification.findOne({
        recipient: finder1Id,
        type: 'NEGOTIATION_REJECTED',
        relatedNegotiation: offer2Id,
      });

      const passed =
        res.status === 200 &&
        Boolean(receivedNotif) &&
        receivedNotif.notification?.type === 'NEGOTIATION_REJECTED' &&
        Boolean(dbNotif);

      recordResult(
        23,
        'Provider rejects offer -> Finder receives NEGOTIATION_REJECTED realtime event and DB record',
        passed,
        `Type: ${receivedNotif?.notification?.type}, DB record ID: ${dbNotif?._id}`
      );
    }

    // Create another offer to test Withdrawal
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
        }),
      });
      const data = await res.json();
      offer3Id = data.negotiation._id;
    }

    // TEST 24: Finder withdraws offer -> Provider receives NEGOTIATION_WITHDRAWN notification
    {
      const notifPromise = new Promise((resolve) => {
        provider1Socket.once('notification:new', (d) => resolve(d));
      });

      const res = await fetch(`${BASE_URL}/negotiations/${offer3Id}/withdraw`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${finder1Token}`,
        },
      });
      const data = await res.json();

      const receivedNotif = await Promise.race([
        notifPromise,
        new Promise((resolve) => setTimeout(() => resolve(null), 2000)),
      ]);

      const dbNotif = await Notification.findOne({
        recipient: provider1Id,
        type: 'NEGOTIATION_WITHDRAWN',
        relatedNegotiation: offer3Id,
      });

      const passed =
        res.status === 200 &&
        Boolean(receivedNotif) &&
        receivedNotif.notification?.type === 'NEGOTIATION_WITHDRAWN' &&
        Boolean(dbNotif);

      recordResult(
        24,
        'Finder withdraws offer -> Provider receives NEGOTIATION_WITHDRAWN realtime event and DB record',
        passed,
        `Type: ${receivedNotif?.notification?.type}, DB record ID: ${dbNotif?._id}`
      );
    }

    // TEST 25: Database-First Ordering (Failed DB request emits NO socket event and creates NO notification)
    {
      let providerReceived = false;
      const listener = () => {
        providerReceived = true;
      };
      provider1Socket.on('notification:new', listener);

      const notifsBefore = await Notification.countDocuments();

      // Submit an invalid booking request (spotsRequested = -5)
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
          spotsRequested: -5,
        }),
      });
      const data = await res.json();

      await new Promise((resolve) => setTimeout(resolve, 300));
      provider1Socket.off('notification:new', listener);

      const notifsAfter = await Notification.countDocuments();

      const passed =
        res.status === 400 &&
        !providerReceived &&
        notifsAfter === notifsBefore;

      recordResult(
        25,
        'Failed database operation does NOT emit notification or socket event',
        passed,
        `HTTP Status: ${res.status}, Socket event emitted: ${providerReceived}, DB notifs delta: ${notifsAfter - notifsBefore}`
      );
    }

    console.log('\n======================================================');
    console.log(`🎉 ALL ${results.length} PHASE 10 TESTS PASSED SUCCESSFULLY!`);
    console.log('======================================================\n');
  } finally {
    // Disconnect all test client sockets
    for (const s of clientSockets) {
      if (s.connected) {
        s.disconnect();
      }
    }

    // Close Socket.IO and HTTP server
    await closeSocket();
    await new Promise((resolve) => httpServer.close(resolve));

    // Cleanup DB records
    const testUsers = await User.find({ email: /@test-phase10\.com$/i });
    const testUserIds = testUsers.map((u) => u._id);
    await Notification.deleteMany({ recipient: { $in: testUserIds } });
    await Negotiation.deleteMany({
      $or: [{ finder: { $in: testUserIds } }, { provider: { $in: testUserIds } }],
    });
    await Booking.deleteMany({
      $or: [{ finder: { $in: testUserIds } }, { provider: { $in: testUserIds } }],
    });
    await ParkingListing.deleteMany({ provider: { $in: testUserIds } });
    await ProviderProfile.deleteMany({ user: { $in: testUserIds } });
    await User.deleteMany({ email: /@test-phase10\.com$/i });

    await mongoose.disconnect();
    console.log('🔌 Test server closed and database disconnected.');
  }
}

runPhase10Tests().catch((err) => {
  console.error('\n❌ FATAL TEST FAILURE IN PHASE 10:');
  console.error(err);
  process.exit(1);
});

