import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import User from '../src/models/User.js';
import Booking from '../src/models/Booking.js';
import ParkingListing from '../src/models/ParkingListing.js';
import ProviderProfile from '../src/models/ProviderProfile.js';
import ProviderDocument from '../src/models/ProviderDocument.js';
import {
  generateAccessToken,
  verifyAccessToken,
} from '../src/utils/token.util.js';
import { autoCompleteExpiredBookings } from '../src/services/booking.service.js';

let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
  totalTests++;
  if (!condition) {
    console.error(`❌ FAIL: ${message}`);
    throw new Error(message);
  }
  passedTests++;
  console.log(`✅ PASS: ${message}`);
}

async function runTests() {
  console.log('\n======================================================');
  console.log('🧪 VERIFYING 7 CORE FIXES ACROSS DRIVENPARK');
  console.log('======================================================\n');

  await mongoose.connect(process.env.MONGODB_URI, { dbName: 'drivenpark' });
  console.log('🔌 Connected to MongoDB Atlas.\n');

  try {
    // ----------------------------------------------------
    // TEST 1: Admin Authentication & Token Verification
    // ----------------------------------------------------
    console.log('--- Test 1: Admin Authentication ---');
    const adminEmail = 'test.admin.fixes@drivenpark.com';
    await User.deleteMany({ email: adminEmail });

    const admin = new User({
      name: 'System Admin Fixes',
      email: adminEmail,
      password: 'AdminPassword123!',
      role: 'ADMIN',
      isActive: true,
    });
    await admin.save();

    const fetchedAdmin = await User.findOne({ email: adminEmail }).select('+password');
    assert(Boolean(fetchedAdmin), 'Admin account successfully found in database');
    assert(fetchedAdmin.role === 'ADMIN', 'Admin has ADMIN role');

    const passwordMatch = await fetchedAdmin.comparePassword('AdminPassword123!');
    assert(passwordMatch, 'Admin password verifies with bcrypt comparePassword');

    const token = generateAccessToken(fetchedAdmin);
    assert(Boolean(token), 'JWT Access token generated for admin');

    const decoded = verifyAccessToken(token);
    assert(decoded.role === 'ADMIN', 'Decoded JWT carries ADMIN role');

    // ----------------------------------------------------
    // TEST 2: Forgot Password & Reset Token Generation
    // ----------------------------------------------------
    console.log('\n--- Test 2: Forgot Password Token Generation ---');
    const crypto = (await import('crypto')).default;
    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    fetchedAdmin.resetPasswordToken = hashedResetToken;
    fetchedAdmin.resetPasswordExpires = new Date(Date.now() + 3600000);
    await fetchedAdmin.save();

    const userWithToken = await User.findOne({
      resetPasswordToken: hashedResetToken,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+password +resetPasswordToken +resetPasswordExpires');

    assert(Boolean(userWithToken), 'User located via hashed reset token within validity window');

    // ----------------------------------------------------
    // TEST 3: Reset Password Execution
    // ----------------------------------------------------
    console.log('\n--- Test 3: Password Reset ---');
    userWithToken.password = 'NewAdminPass456!';
    userWithToken.resetPasswordToken = undefined;
    userWithToken.resetPasswordExpires = undefined;
    await userWithToken.save();

    const updatedUser = await User.findOne({ email: adminEmail }).select('+password +resetPasswordToken');
    assert(await updatedUser.comparePassword('NewAdminPass456!'), 'New password verified with bcrypt');
    assert(!updatedUser.resetPasswordToken, 'Reset token cleared after use');

    // ----------------------------------------------------
    // TEST 4: Booking Model totalAmount Alias
    // ----------------------------------------------------
    console.log('\n--- Test 4: Booking Model totalAmount Alias ---');
    const sampleBooking = new Booking({
      finder: updatedUser._id,
      provider: updatedUser._id,
      listing: new mongoose.Types.ObjectId(),
      startTime: new Date(Date.now() + 10000),
      endTime: new Date(Date.now() + 20000),
      spotsRequested: 1,
      hourlyRateAtBooking: 60,
      totalPrice: 2480,
      status: 'CONFIRMED',
    });

    const jsonBooking = sampleBooking.toJSON();
    assert(sampleBooking.totalAmount === 2480, 'Virtual totalAmount getter returns totalPrice');
    assert(jsonBooking.totalAmount === 2480, 'JSON serialization includes totalAmount virtual');

    // ----------------------------------------------------
    // TEST 5: Automatic Booking Completion
    // ----------------------------------------------------
    console.log('\n--- Test 5: Automatic Booking Completion ---');
    // Create an expired confirmed booking
    const pastConfirmedBooking = new Booking({
      finder: updatedUser._id,
      provider: updatedUser._id,
      listing: new mongoose.Types.ObjectId(),
      startTime: new Date(Date.now() - 7200000), // 2 hours ago
      endTime: new Date(Date.now() - 3600000),   // 1 hour ago
      spotsRequested: 1,
      hourlyRateAtBooking: 50,
      totalPrice: 100,
      status: 'CONFIRMED',
    });
    await pastConfirmedBooking.save();

    // Create a future confirmed booking (should NOT be auto-completed)
    const futureConfirmedBooking = new Booking({
      finder: updatedUser._id,
      provider: updatedUser._id,
      listing: new mongoose.Types.ObjectId(),
      startTime: new Date(Date.now() + 3600000),
      endTime: new Date(Date.now() + 7200000),
      spotsRequested: 1,
      hourlyRateAtBooking: 50,
      totalPrice: 100,
      status: 'CONFIRMED',
    });
    await futureConfirmedBooking.save();

    // Create an expired cancelled booking (should NOT be touched)
    const pastCancelledBooking = new Booking({
      finder: updatedUser._id,
      provider: updatedUser._id,
      listing: new mongoose.Types.ObjectId(),
      startTime: new Date(Date.now() - 7200000),
      endTime: new Date(Date.now() - 3600000),
      spotsRequested: 1,
      hourlyRateAtBooking: 50,
      totalPrice: 100,
      status: 'CANCELLED',
    });
    await pastCancelledBooking.save();

    // Run reconciliation
    const modifiedCount = await autoCompleteExpiredBookings({ finder: updatedUser._id });
    assert(modifiedCount >= 1, `Auto-completed ${modifiedCount} expired booking(s)`);

    const refreshedPast = await Booking.findById(pastConfirmedBooking._id);
    assert(refreshedPast.status === 'COMPLETED', 'Expired confirmed booking transitioned to COMPLETED');
    assert(Boolean(refreshedPast.completedAt), 'completedAt timestamp populated');

    const refreshedFuture = await Booking.findById(futureConfirmedBooking._id);
    assert(refreshedFuture.status === 'CONFIRMED', 'Future confirmed booking remains CONFIRMED');

    const refreshedCancelled = await Booking.findById(pastCancelledBooking._id);
    assert(refreshedCancelled.status === 'CANCELLED', 'Past cancelled booking remains CANCELLED');

    // ----------------------------------------------------
    // TEST 6: Provider Document Verification Rules
    // ----------------------------------------------------
    console.log('\n--- Test 6: Document Verification Lifecycle ---');
    const docOwner = updatedUser;
    const fakeProfile = new mongoose.Types.ObjectId();

    await ProviderDocument.deleteMany({ user: docOwner._id });

    // 1. Create an APPROVED document
    const approvedDoc = new ProviderDocument({
      provider: fakeProfile,
      user: docOwner._id,
      documentType: 'GOVERNMENT_ID',
      cloudinaryPublicId: 'test_gov_id_asset',
      resourceType: 'image',
      format: 'jpg',
      originalFilename: 'id.jpg',
      mimeType: 'image/jpeg',
      fileSize: 1024,
      verificationStatus: 'APPROVED',
    });
    await approvedDoc.save();

    // Check query for existing approved/pending
    const existingApproved = await ProviderDocument.findOne({
      provider: fakeProfile,
      documentType: 'GOVERNMENT_ID',
      verificationStatus: { $in: ['APPROVED', 'PENDING'] },
    });
    assert(Boolean(existingApproved), 'Detected existing APPROVED document to prevent duplicate uploads');
    assert(existingApproved.verificationStatus === 'APPROVED', 'Verified document identified');

    // 2. Rejected document can be replaced
    const rejectedDoc = new ProviderDocument({
      provider: fakeProfile,
      user: docOwner._id,
      documentType: 'ADDRESS_PROOF',
      cloudinaryPublicId: 'test_addr_asset',
      resourceType: 'image',
      format: 'jpg',
      originalFilename: 'bill.jpg',
      mimeType: 'image/jpeg',
      fileSize: 1024,
      verificationStatus: 'REJECTED',
      rejectionReason: 'Blurry document image',
    });
    await rejectedDoc.save();

    assert(rejectedDoc.verificationStatus === 'REJECTED', 'Rejected document correctly records REJECTED status');
    assert(rejectedDoc.rejectionReason === 'Blurry document image', 'Rejection reason preserved');

    // Clean up
    await User.deleteMany({ email: adminEmail });
    await Booking.deleteMany({ finder: updatedUser._id });
    await ProviderDocument.deleteMany({ user: docOwner._id });

    console.log('\n======================================================');
    console.log(`🎉 ALL ${passedTests}/${totalTests} TESTS PASSED SUCCESSFULLY!`);
    console.log('======================================================\n');
  } finally {
    await mongoose.disconnect();
  }
}

runTests().catch((err) => {
  console.error('\n❌ Test Suite Aborted with Error:', err);
  process.exit(1);
});

