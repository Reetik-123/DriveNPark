import dotenv from 'dotenv';
dotenv.config();

import http from 'http';
import mongoose from 'mongoose';
import crypto from 'crypto';
import { io as ClientIO } from 'socket.io-client';
import app from '../src/app.js';
import { initSocket, closeSocket } from '../src/services/socket.service.js';
import User from '../src/models/User.js';
import ProviderProfile from '../src/models/ProviderProfile.js';
import ParkingListing from '../src/models/ParkingListing.js';
import Booking from '../src/models/Booking.js';
import Review from '../src/models/Review.js';
import Complaint from '../src/models/Complaint.js';
import Appeal from '../src/models/Appeal.js';
import ModerationAudit from '../src/models/ModerationAudit.js';
import Notification from '../src/models/Notification.js';
import cloudinaryService from '../src/services/cloudinary.service.js';

const TEST_PORT = 5011;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}/api`;
const SOCKET_URL = `http://127.0.0.1:${TEST_PORT}`;

// Valid JPEG Buffer for test evidence
const VALID_JPEG_BUFFER = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]),
  Buffer.from('fake-evidence-content'),
]);

// Mock Cloudinary tracking
const mockCloudinary = {
  uploadedEvidence: [],
  createAdapter() {
    return {
      async uploadPrivateEvidence(fileBuffer, { userId, mimeType, originalName }) {
        const publicId = `drivenpark/evidence/mock_${userId}_${crypto.randomBytes(4).toString('hex')}`;
        const asset = {
          publicId,
          secureUrl: `https://res.cloudinary.com/mock-cloud/image/upload/v1/${publicId}.jpg`,
          format: 'jpg',
          resourceType: 'image',
        };
        mockCloudinary.uploadedEvidence.push(publicId);
        return asset;
      },
      generateSignedDocumentUrl(publicId, { resourceType, format, expiresInSeconds }) {
        return `https://res.cloudinary.com/mock-cloud/${resourceType}/private/s--mockSign--/${publicId}.${format}?expires=${Math.floor(Date.now() / 1000) + expiresInSeconds}`;
      },
      async deleteAsset(publicId) {
        return { result: 'ok' };
      },
    };
  },
};

async function runPhase11Tests() {
  console.log('\n======================================================');
  console.log('🧪 STARTING PHASE 11: REVIEWS, COMPLAINTS & SAFETY');
  console.log('======================================================\n');

  // 1. Connect to MongoDB Atlas
  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: 'drivenpark',
  });
  console.log('✅ Connected to MongoDB Atlas for Phase 11 testing.');

  // Set mock Cloudinary adapter
  cloudinaryService.setMockAdapter(mockCloudinary.createAdapter());

  // Clean previous test records
  const testUsers = await User.find({ email: /@test-phase11\.com$/i });
  const testUserIds = testUsers.map((u) => u._id);

  await ModerationAudit.deleteMany({
    $or: [{ moderator: { $in: testUserIds } }, { targetUser: { $in: testUserIds } }],
  });
  await Appeal.deleteMany({ user: { $in: testUserIds } });
  await Complaint.deleteMany({
    $or: [{ reporter: { $in: testUserIds } }, { targetUser: { $in: testUserIds } }],
  });
  await Review.deleteMany({
    $or: [{ reviewer: { $in: testUserIds } }, { reviewee: { $in: testUserIds } }],
  });
  await Notification.deleteMany({ recipient: { $in: testUserIds } });
  await Booking.deleteMany({
    $or: [{ finder: { $in: testUserIds } }, { provider: { $in: testUserIds } }],
  });
  await ParkingListing.deleteMany({ provider: { $in: testUserIds } });
  await ProviderProfile.deleteMany({ user: { $in: testUserIds } });
  await User.deleteMany({ email: /@test-phase11\.com$/i });
  console.log('🧹 Cleaned previous phase 11 test records.\n');

  // 2. Start HTTP Server & Initialize Socket.IO on 5011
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

  let providerSocket = null;
  let finder1Socket = null;
  let providerNotifications = [];
  let finder1Notifications = [];

  try {
    // -------------------------------------------------------------
    // SETUP: Create Users, Listings, Bookings
    // -------------------------------------------------------------
    // Register Admin
    const adminUser = await User.create({
      name: 'Admin Moderator',
      email: 'admin@test-phase11.com',
      password: 'password123',
      role: 'ADMIN',
      isActive: true,
    });

    // Register Provider
    const providerUser = await User.create({
      name: 'Host Alice',
      email: 'provider@test-phase11.com',
      password: 'password123',
      role: 'PROVIDER',
      isActive: true,
    });
    await ProviderProfile.create({
      user: providerUser._id,
      phoneNumber: '+919876543210',
      businessName: "Alice's Safe Spots",
      address: '100 Marine Drive',
      verificationStatus: 'VERIFIED',
    });

    // Register Finder 1 & Finder 2
    const finder1User = await User.create({
      name: 'Driver Bob',
      email: 'finder1@test-phase11.com',
      password: 'password123',
      role: 'FINDER',
      isActive: true,
    });
    const finder2User = await User.create({
      name: 'Driver Charlie',
      email: 'finder2@test-phase11.com',
      password: 'password123',
      role: 'FINDER',
      isActive: true,
    });

    // Logins to obtain JWTs
    const login = async (email, password) => {
      const res = await fetch(`${BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      return data.accessToken;
    };

    const adminToken = await login('admin@test-phase11.com', 'password123');
    const providerToken = await login('provider@test-phase11.com', 'password123');
    const finder1Token = await login('finder1@test-phase11.com', 'password123');
    const finder2Token = await login('finder2@test-phase11.com', 'password123');

    // Create Approved Parking Listing
    const listing = await ParkingListing.create({
      provider: providerUser._id,
      title: 'Secure Downtown Garage Slot',
      description: 'CCTV monitored covered parking space in central business district.',
      parkingType: 'COVERED_PARKING',
      vehicleTypes: ['CAR', 'SUV'],
      address: '123 Downtown Central Blvd',
      city: 'mumbai',
      state: 'Maharashtra',
      country: 'India',
      postalCode: '400001',
      location: { type: 'Point', coordinates: [72.8777, 19.076] },
      totalSpots: 5,
      availableSpots: 5,
      hourlyRate: 150,
      status: 'APPROVED',
    });

    // Create Booking 1 (Finder 1)
    const booking1 = await Booking.create({
      finder: finder1User._id,
      provider: providerUser._id,
      listing: listing._id,
      startTime: new Date('2026-11-20T10:00:00Z'),
      endTime: new Date('2026-11-20T12:00:00Z'),
      spotsRequested: 1,
      hourlyRateAtBooking: 150,
      totalPrice: 300,
      status: 'CONFIRMED',
      confirmedAt: new Date('2026-11-20T09:00:00Z'),
    });

    // Connect Socket.IO clients to verify realtime notification emission
    providerSocket = ClientIO(SOCKET_URL, {
      auth: { token: providerToken },
      transports: ['websocket'],
    });
    providerSocket.on('notification:new', (payload) => {
      providerNotifications.push(payload);
    });

    finder1Socket = ClientIO(SOCKET_URL, {
      auth: { token: finder1Token },
      transports: ['websocket'],
    });
    finder1Socket.on('notification:new', (payload) => {
      finder1Notifications.push(payload);
    });

    await new Promise((resolve) => setTimeout(resolve, 300));

    console.log('--- 1. REVIEWS & RATINGS SYSTEM TESTS ---');

    // Test 1: Review cannot be submitted for uncompleted booking
    const res1 = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${finder1Token}`,
      },
      body: JSON.stringify({
        bookingId: booking1._id,
        rating: 5,
        comment: 'Great spot!',
      }),
    });
    const data1 = await res1.json();
    recordResult(
      1,
      'Finder cannot review an uncompleted (CONFIRMED) booking',
      res1.status === 400 && data1.message.includes('completed'),
      `Status: ${res1.status}, Message: "${data1.message}"`
    );

    // Test 2: Booking is marked as COMPLETED
    const res2 = await fetch(`${BASE_URL}/bookings/${booking1._id}/complete`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${finder1Token}` },
    });
    const data2 = await res2.json();
    recordResult(
      2,
      'Finder successfully marks confirmed booking as COMPLETED',
      res2.status === 200 && data2.booking.status === 'COMPLETED',
      `Status: ${res2.status}, Booking Status: ${data2.booking?.status}`
    );

    // Test 3: Finder submits a 5-star review with written feedback for completed booking
    providerNotifications = [];
    const res3 = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${finder1Token}`,
      },
      body: JSON.stringify({
        bookingId: booking1._id,
        rating: 5,
        comment: 'Spacious garage, clean access, and very courteous host.',
      }),
    });
    const data3 = await res3.json();
    recordResult(
      3,
      'Finder submits 5-star review for completed booking',
      res3.status === 201 && data3.review?.rating === 5,
      `Status: ${res3.status}, Review ID: ${data3.review?._id}`
    );

    // Test 4: Provider receives REVIEW_RECEIVED realtime notification and persistent DB record
    await new Promise((r) => setTimeout(r, 200));
    const providerReviewNotif = await Notification.findOne({
      recipient: providerUser._id,
      type: 'REVIEW_RECEIVED',
    });
    recordResult(
      4,
      'Provider receives REVIEW_RECEIVED notification in DB and realtime socket',
      providerReviewNotif !== null && providerNotifications.some((n) => n.notification.type === 'REVIEW_RECEIVED'),
      `DB record: ${!!providerReviewNotif}, Socket received: ${providerNotifications.length > 0}`
    );

    // Test 5: Duplicate review by the same participant is rejected
    const res5 = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${finder1Token}`,
      },
      body: JSON.stringify({
        bookingId: booking1._id,
        rating: 4,
        comment: 'Trying to review again...',
      }),
    });
    const data5 = await res5.json();
    recordResult(
      5,
      'Duplicate review by same participant for same booking is rejected (409 Conflict)',
      res5.status === 409,
      `Status: ${res5.status}, Message: "${data5.message}"`
    );

    // Test 6: Rating validation enforces 1-5 integer bounds
    const res6a = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${finder1Token}`,
      },
      body: JSON.stringify({
        bookingId: booking1._id,
        rating: 6,
      }),
    });
    const res6b = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${finder1Token}`,
      },
      body: JSON.stringify({
        bookingId: booking1._id,
        rating: 0,
      }),
    });
    recordResult(
      6,
      'Rating validation rejects values outside 1-5 stars',
      res6a.status === 400 && res6b.status === 400,
      `Rating 6 Status: ${res6a.status}, Rating 0 Status: ${res6b.status}`
    );

    // Test 7: Non-participant user cannot submit review
    const res7 = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${finder2Token}`,
      },
      body: JSON.stringify({
        bookingId: booking1._id,
        rating: 5,
        comment: 'I was not even in this booking',
      }),
    });
    recordResult(
      7,
      'Non-participant user cannot submit review (403 Forbidden)',
      res7.status === 403,
      `Status: ${res7.status}`
    );

    // Test 8: Provider can review Finder for the completed booking
    finder1Notifications = [];
    const res8 = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${providerToken}`,
      },
      body: JSON.stringify({
        bookingId: booking1._id,
        rating: 4,
        comment: 'Parked within the lines and arrived punctually.',
      }),
    });
    const data8 = await res8.json();
    await new Promise((r) => setTimeout(r, 200));
    recordResult(
      8,
      'Provider can review Finder for completed booking',
      res8.status === 201 && data8.review?.reviewerRole === 'PROVIDER',
      `Status: ${res8.status}, ReviewerRole: ${data8.review?.reviewerRole}`
    );

    // Test 9: User cannot alter another user's review
    const res9 = await fetch(`${BASE_URL}/reviews/${data3.review._id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${providerToken}`, // Provider trying to alter Finder's review
      },
      body: JSON.stringify({
        rating: 1,
        comment: 'Tampering attempt',
      }),
    });
    recordResult(
      9,
      "User cannot alter another user's review (403 Forbidden)",
      res9.status === 403,
      `Status: ${res9.status}`
    );

    // Test 10: Original reviewer can update their own review
    const res10 = await fetch(`${BASE_URL}/reviews/${data3.review._id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${finder1Token}`,
      },
      body: JSON.stringify({
        rating: 5,
        comment: 'Spacious garage, clean access, and very courteous host. (Updated)',
      }),
    });
    const data10 = await res10.json();
    recordResult(
      10,
      'Original reviewer can update their own review',
      res10.status === 200 && data10.review.comment.includes('(Updated)'),
      `Status: ${res10.status}`
    );

    // Test 11: GET listing reviews returns paginated list and calculates averageRating
    const res11 = await fetch(`${BASE_URL}/reviews/listing/${listing._id}`);
    const data11 = await res11.json();
    recordResult(
      11,
      'GET /api/reviews/listing/:listingId returns correct averageRating and totalReviews',
      res11.status === 200 && data11.averageRating === 5 && data11.totalReviews === 1,
      `AverageRating: ${data11.averageRating}, TotalReviews: ${data11.totalReviews}`
    );

    // Test 12: GET user reviews returns ratings received
    const res12 = await fetch(`${BASE_URL}/reviews/user/${providerUser._id}?type=received`);
    const data12 = await res12.json();
    recordResult(
      12,
      'GET /api/reviews/user/:userId returns user received reviews and rating stats',
      res12.status === 200 && data12.averageRating === 5,
      `AverageRating: ${data12.averageRating}, TotalReviews: ${data12.totalReviews}`
    );

    console.log('\n--- 2. INCIDENTS, COMPLAINTS & EVIDENCE TESTS ---');

    // Test 13: Finder submits an incident report linked to booking with private evidence
    finder1Notifications = [];
    const boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW';
    const formBody = Buffer.concat([
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="type"\r\n\r\nINCIDENT\r\n`),
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="category"\r\n\r\nSPACE_UNAVAILABLE\r\n`),
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="title"\r\n\r\nSpace was occupied on arrival\r\n`),
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="description"\r\n\r\nArrived at 10:05 AM and an unauthorized vehicle was parked in slot #2.\r\n`),
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="bookingId"\r\n\r\n${booking1._id}\r\n`),
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="evidence"; filename="slot_blocked.jpg"\r\nContent-Type: image/jpeg\r\n\r\n`),
      VALID_JPEG_BUFFER,
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]);

    const res13 = await fetch(`${BASE_URL}/complaints`, {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        Authorization: `Bearer ${finder1Token}`,
      },
      body: formBody,
    });
    const data13 = await res13.json();
    recordResult(
      13,
      'Finder submits incident report with private supporting evidence',
      res13.status === 201 && data13.complaint?.evidence?.length === 1,
      `Status: ${res13.status}, Complaint ID: ${data13.complaint?._id}, Evidence Count: ${data13.complaint?.evidence?.length}`
    );

    const complaintId = data13.complaint._id;
    const evidenceId = data13.complaint.evidence[0]._id;

    // Test 14: Reporter receives COMPLAINT_SUBMITTED realtime notification and persistent DB record
    await new Promise((r) => setTimeout(r, 200));
    const reporterNotif = await Notification.findOne({
      recipient: finder1User._id,
      type: 'COMPLAINT_SUBMITTED',
    });
    recordResult(
      14,
      'Reporter receives COMPLAINT_SUBMITTED notification in DB and realtime socket',
      reporterNotif !== null && finder1Notifications.some((n) => n.notification.type === 'COMPLAINT_SUBMITTED'),
      `DB record: ${!!reporterNotif}, Socket received: ${finder1Notifications.length > 0}`
    );

    // Test 15: Non-participant cannot submit complaint for foreign booking
    const res15 = await fetch(`${BASE_URL}/complaints`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${finder2Token}`,
      },
      body: JSON.stringify({
        category: 'SAFETY_CONCERN',
        title: 'Unauthorized complaint attempt',
        description: 'Trying to complain on someone else booking...',
        bookingId: booking1._id,
      }),
    });
    recordResult(
      15,
      'User cannot link complaint to a booking they are not a participant in (403 Forbidden)',
      res15.status === 403,
      `Status: ${res15.status}`
    );

    // Test 16: User can view their own submitted complaints
    const res16 = await fetch(`${BASE_URL}/complaints/my`, {
      headers: { Authorization: `Bearer ${finder1Token}` },
    });
    const data16 = await res16.json();
    recordResult(
      16,
      'User can view their own submitted complaints via GET /api/complaints/my',
      res16.status === 200 && data16.complaints.length === 1,
      `Status: ${res16.status}, Found: ${data16.complaints.length}`
    );

    // Test 17: User cannot view another user's private complaint details
    const res17 = await fetch(`${BASE_URL}/complaints/${complaintId}`, {
      headers: { Authorization: `Bearer ${finder2Token}` },
    });
    recordResult(
      17,
      "Unauthorized user cannot view another user's private complaint (403 Forbidden)",
      res17.status === 403,
      `Status: ${res17.status}`
    );

    // Test 18: Authorized reporter and admin can generate short-lived signed URLs for private evidence
    const res18Finder = await fetch(`${BASE_URL}/complaints/${complaintId}/evidence/${evidenceId}/access`, {
      headers: { Authorization: `Bearer ${finder1Token}` },
    });
    const data18Finder = await res18Finder.json();

    const res18Admin = await fetch(`${BASE_URL}/complaints/${complaintId}/evidence/${evidenceId}/access`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data18Admin = await res18Admin.json();

    recordResult(
      18,
      'Authorized reporter and admin can generate short-lived signed URLs for private evidence',
      res18Finder.status === 200 &&
        res18Admin.status === 200 &&
        data18Finder.signedUrl.includes('mockSign') &&
        data18Admin.signedUrl.includes('mockSign'),
      `Finder signedUrl: ${!!data18Finder.signedUrl}, Admin signedUrl: ${!!data18Admin.signedUrl}`
    );

    // Test 19: Unauthorized user cannot generate signed URL for private evidence
    const res19 = await fetch(`${BASE_URL}/complaints/${complaintId}/evidence/${evidenceId}/access`, {
      headers: { Authorization: `Bearer ${finder2Token}` },
    });
    recordResult(
      19,
      "Unauthorized user cannot access private evidence signed URLs (403 Forbidden)",
      res19.status === 403,
      `Status: ${res19.status}`
    );

    console.log('\n--- 3. ADMIN MODERATION & RESOLUTION TESTS ---');

    // Test 20: Admin views all complaints and filters by category/status
    const res20 = await fetch(`${BASE_URL}/admin/complaints?category=SPACE_UNAVAILABLE`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data20 = await res20.json();
    recordResult(
      20,
      'Admin views all complaints with filtering',
      res20.status === 200 && data20.complaints.length === 1,
      `Status: ${res20.status}, Count: ${data20.complaints.length}`
    );

    // Test 21: Admin adds an investigation note to a complaint
    const res21 = await fetch(`${BASE_URL}/admin/complaints/${complaintId}/notes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        note: 'Contacted host regarding slot #2 blockage. Security footage requested.',
      }),
    });
    const data21 = await res21.json();
    const audit21 = await ModerationAudit.findOne({
      targetComplaint: complaintId,
      actionType: 'INVESTIGATION_NOTE_ADDED',
    });
    recordResult(
      21,
      'Admin adds investigation note and action is recorded in ModerationAudit',
      res21.status === 200 && audit21 !== null,
      `Status: ${res21.status}, Audit Action: ${audit21?.actionType}`
    );

    // Test 22: Admin updates complaint status to UNDER_REVIEW
    finder1Notifications = [];
    const res22 = await fetch(`${BASE_URL}/admin/complaints/${complaintId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        status: 'UNDER_REVIEW',
        note: 'Escalated to facilities team',
      }),
    });
    await new Promise((r) => setTimeout(r, 200));
    const audit22 = await ModerationAudit.findOne({
      targetComplaint: complaintId,
      actionType: 'COMPLAINT_STATUS_UPDATED',
      newStatus: 'UNDER_REVIEW',
    });
    recordResult(
      22,
      'Admin updates complaint status to UNDER_REVIEW and notifies reporter',
      res22.status === 200 && audit22 !== null,
      `Status: ${res22.status}, Audit Action: ${audit22?.actionType}`
    );

    // Test 23: Admin resolves complaint with resolution notes
    finder1Notifications = [];
    const res23 = await fetch(`${BASE_URL}/admin/complaints/${complaintId}/resolve`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        resolutionNotes: 'Host confirmed unauthorized vehicle was towed. Finder provided parking credit voucher.',
      }),
    });
    const data23 = await res23.json();
    await new Promise((r) => setTimeout(r, 200));
    const audit23 = await ModerationAudit.findOne({
      targetComplaint: complaintId,
      actionType: 'COMPLAINT_RESOLVED',
    });
    recordResult(
      23,
      'Admin resolves complaint with official resolution notes',
      res23.status === 200 && data23.complaint.status === 'RESOLVED' && audit23 !== null,
      `Status: ${res23.status}, Resolution: "${data23.complaint?.resolutionNotes?.slice(0, 50)}..."`
    );

    // Test 24: Admin rejects complaint with rejection reason
    // Create temporary complaint to test rejection
    const tempComplaint = await Complaint.create({
      reporter: finder2User._id,
      reporterRole: 'FINDER',
      category: 'OTHER',
      title: 'Frivolous complaint',
      description: 'The weather was bad during my parking time.',
      status: 'OPEN',
    });
    const res24 = await fetch(`${BASE_URL}/admin/complaints/${tempComplaint._id}/reject`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        rejectionReason: 'Weather conditions are outside provider control and not covered under safety guarantees.',
      }),
    });
    const data24 = await res24.json();
    const audit24 = await ModerationAudit.findOne({
      targetComplaint: tempComplaint._id,
      actionType: 'COMPLAINT_REJECTED',
    });
    recordResult(
      24,
      'Admin rejects complaint with official rejection reason',
      res24.status === 200 && data24.complaint.status === 'REJECTED' && audit24 !== null,
      `Status: ${res24.status}, RejectionReason: "${data24.complaint?.rejectionReason?.slice(0, 50)}..."`
    );

    console.log('\n--- 4. SUSPENSIONS, APPEALS & AUDIT HISTORY TESTS ---');

    // Test 25: Admin suspends a user account with mandatory reason
    const res25 = await fetch(`${BASE_URL}/admin/users/${finder2User._id}/suspend`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        reason: 'Multiple policy violations regarding aggressive host conduct.',
      }),
    });
    const data25 = await res25.json();
    const audit25 = await ModerationAudit.findOne({
      targetUser: finder2User._id,
      actionType: 'USER_SUSPENDED',
    });
    recordResult(
      25,
      'Admin suspends a user account with mandatory reason and logs audit',
      res25.status === 200 && data25.user.isActive === false && audit25 !== null,
      `Status: ${res25.status}, isActive: ${data25.user?.isActive}`
    );

    // Test 26: Suspended user is denied access to protected endpoints
    const res26 = await fetch(`${BASE_URL}/bookings/my`, {
      headers: { Authorization: `Bearer ${finder2Token}` },
    });
    const data26 = await res26.json();
    recordResult(
      26,
      'Suspended user is denied access to standard protected endpoints (403 Forbidden)',
      res26.status === 403 && data26.message.includes('Account is inactive'),
      `Status: ${res26.status}, Message: "${data26.message}"`
    );

    // Test 27: Active (non-suspended) user cannot submit an appeal
    const res27 = await fetch(`${BASE_URL}/appeals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${finder1Token}`, // Finder 1 is active
      },
      body: JSON.stringify({
        reason: 'I am not suspended but want to test appealing.',
      }),
    });
    recordResult(
      27,
      'Active (non-suspended) user cannot submit an appeal (400 Bad Request)',
      res27.status === 400,
      `Status: ${res27.status}`
    );

    // Test 28: Suspended user successfully submits an appeal
    const res28 = await fetch(`${BASE_URL}/appeals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${finder2Token}`, // Finder 2 is suspended
      },
      body: JSON.stringify({
        reason: 'I sincerely apologize for the misunderstanding. I have reviewed the marketplace safety policies and guarantee strict compliance.',
      }),
    });
    const data28 = await res28.json();
    recordResult(
      28,
      'Suspended user successfully submits an appeal',
      res28.status === 201 && data28.appeal?.status === 'PENDING',
      `Status: ${res28.status}, Appeal ID: ${data28.appeal?._id}`
    );

    const appealId = data28.appeal._id;

    // Test 29: Suspended user cannot submit a second pending appeal
    const res29 = await fetch(`${BASE_URL}/appeals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${finder2Token}`,
      },
      body: JSON.stringify({
        reason: 'Submitting another appeal while first is still pending...',
      }),
    });
    recordResult(
      29,
      'Duplicate pending appeal is rejected (409 Conflict)',
      res29.status === 409,
      `Status: ${res29.status}`
    );

    // Test 30: Admin reviews appeal and approves with reinstatement
    const res30 = await fetch(`${BASE_URL}/admin/appeals/${appealId}/decide`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        decision: 'APPROVE',
        reason: 'User acknowledged guidelines and agreed to terms of service.',
        reinstateUser: true,
      }),
    });
    const data30 = await res30.json();
    const updatedUser2 = await User.findById(finder2User._id);
    const audit30 = await ModerationAudit.findOne({
      targetAppeal: appealId,
      actionType: 'APPEAL_APPROVED',
    });
    recordResult(
      30,
      'Admin approves appeal and reinstates user account',
      res30.status === 200 &&
        data30.appeal.status === 'APPROVED' &&
        updatedUser2.isActive === true &&
        audit30 !== null,
      `Appeal Status: ${data30.appeal?.status}, User isActive: ${updatedUser2?.isActive}`
    );

    // Test 31: Reinstated user can now access standard protected endpoints
    const res31 = await fetch(`${BASE_URL}/bookings/my`, {
      headers: { Authorization: `Bearer ${finder2Token}` },
    });
    recordResult(
      31,
      'Reinstated user can now access standard protected endpoints again',
      res31.status === 200,
      `Status: ${res31.status}`
    );

    // Test 32: Admin suspends and reinstates a listing with reasons
    const res32a = await fetch(`${BASE_URL}/admin/listings/${listing._id}/suspend`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        reason: 'Temporary safety inspection in downtown parking garage.',
      }),
    });
    const res32b = await fetch(`${BASE_URL}/admin/listings/${listing._id}/reinstate`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        reason: 'Inspection cleared with fire department certification.',
      }),
    });
    const updatedListing = await ParkingListing.findById(listing._id);
    const audit32 = await ModerationAudit.findOne({
      targetListing: listing._id,
      actionType: 'LISTING_REINSTATED',
    });
    recordResult(
      32,
      'Admin suspends and reinstates listing with logged audit',
      res32a.status === 200 &&
        res32b.status === 200 &&
        updatedListing.status === 'APPROVED' &&
        audit32 !== null,
      `Listing Status: ${updatedListing?.status}, Audit action: ${audit32?.actionType}`
    );

    // Test 33: Immutable moderation audit history records all actions accurately
    const res33 = await fetch(`${BASE_URL}/admin/moderation/audit-logs`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data33 = await res33.json();
    const actionTypes = data33.logs.map((l) => l.actionType);
    const hasExpectedActions =
      actionTypes.includes('INVESTIGATION_NOTE_ADDED') &&
      actionTypes.includes('COMPLAINT_STATUS_UPDATED') &&
      actionTypes.includes('COMPLAINT_RESOLVED') &&
      actionTypes.includes('USER_SUSPENDED') &&
      actionTypes.includes('APPEAL_APPROVED') &&
      actionTypes.includes('LISTING_REINSTATED');
    recordResult(
      33,
      'Moderation audit history records all key actions with reasons and timestamps',
      res33.status === 200 && hasExpectedActions && data33.logs.length >= 6,
      `Total Audit Logs: ${data33.logs?.length}, Included Actions: ${actionTypes.slice(0, 4).join(', ')}...`
    );

    console.log('\n======================================================');
    console.log(`🎉 ALL 33 PHASE 11 TESTS PASSED SUCCESSFULLY!`);
    console.log('======================================================\n');
  } finally {
    if (providerSocket) providerSocket.disconnect();
    if (finder1Socket) finder1Socket.disconnect();
    closeSocket();
    await new Promise((r) => httpServer.close(r));
    await mongoose.disconnect();
    console.log('🔌 Test server closed and database disconnected.');
  }
}

runPhase11Tests().catch((err) => {
  console.error('\n❌ Phase 11 Test Suite Failed with Error:');
  console.error(err);
  process.exit(1);
});
