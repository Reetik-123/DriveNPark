import dotenv from 'dotenv';
import mongoose from 'mongoose';
import http from 'http';
import crypto from 'crypto';
import app from '../src/app.js';
import User from '../src/models/User.js';
import ProviderProfile from '../src/models/ProviderProfile.js';
import ParkingListing from '../src/models/ParkingListing.js';
import ProviderDocument from '../src/models/ProviderDocument.js';
import cloudinaryService from '../src/services/cloudinary.service.js';

dotenv.config();

const TEST_PORT = 5007;
const BASE_URL = `http://localhost:${TEST_PORT}/api`;

// Valid magic-byte buffers for realistic file uploads
const VALID_JPEG_BUFFER = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]),
  Buffer.from('fake-jpeg-data'),
]);
const VALID_PNG_BUFFER = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('fake-png-data'),
]);
const VALID_PDF_BUFFER = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n%%EOF');
const INVALID_EXE_BUFFER = Buffer.from('MZ\x90\x00This is an executable file');

// Mock Cloudinary tracking
const mockState = {
  uploadedAssets: [],
  deletedAssets: [],
  shouldFailUpload: false,
};

const createMockCloudinaryAdapter = () => ({
  async uploadListingImage(fileBuffer, { listingId }) {
    if (mockState.shouldFailUpload) {
      const err = new Error('Simulated Cloudinary upload outage');
      err.statusCode = 502;
      throw err;
    }
    const publicId = `drivenpark/listings/mock_${listingId}_${crypto.randomBytes(4).toString('hex')}`;
    const asset = {
      publicId,
      secureUrl: `https://res.cloudinary.com/mock-cloud/image/upload/v1/${publicId}.jpg`,
      format: 'jpg',
      resourceType: 'image',
    };
    mockState.uploadedAssets.push(asset.publicId);
    return asset;
  },

  async uploadPrivateDocument(fileBuffer, { providerId, mimeType }) {
    if (mockState.shouldFailUpload) {
      const err = new Error('Simulated Cloudinary private upload outage');
      err.statusCode = 502;
      throw err;
    }
    const isPdf = mimeType === 'application/pdf';
    const publicId = `drivenpark/provider-documents/mock_doc_${providerId}_${crypto.randomBytes(4).toString('hex')}`;
    const asset = {
      publicId,
      format: isPdf ? 'pdf' : 'jpg',
      resourceType: isPdf ? 'raw' : 'image',
    };
    mockState.uploadedAssets.push(asset.publicId);
    return asset;
  },

  generateSignedDocumentUrl(publicId, { expiresInSeconds = 300 }) {
    const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
    return `https://api.cloudinary.com/v1_1/mock-cloud/private_download?public_id=${encodeURIComponent(
      publicId
    )}&expires_at=${exp}&signature=mock_sig`;
  },

  async deleteAsset(publicId) {
    mockState.deletedAssets.push(publicId);
    return { result: 'ok' };
  },
});

const results = [];
const recordResult = (num, name, passed, details = '') => {
  results.push({ num, name, passed, details });
  const icon = passed ? '✅' : '❌';
  console.log(`${icon} Test ${num}: ${name}`);
  if (details) console.log(`   └─ ${details}`);
};

const makeFileForm = (fieldName, buffer, filename, mimeType, extraFields = {}) => {
  const form = new FormData();
  const blob = new Blob([buffer], { type: mimeType });
  form.append(fieldName, blob, filename);
  for (const [k, v] of Object.entries(extraFields)) {
    form.append(k, v);
  }
  return form;
};

async function runPhase7Tests() {
  console.log('\n======================================================');
  console.log('🧪 STARTING PHASE 7: CLOUDINARY MEDIA & DOCUMENT SUITE');
  console.log('======================================================\n');

  cloudinaryService.setMockAdapter(createMockCloudinaryAdapter());

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(TEST_PORT, resolve));

  try {
    await mongoose.connect(process.env.MONGODB_URI, { dbName: 'drivenpark' });
    console.log('✅ Connected to MongoDB Atlas for Phase 7 testing.');

    // Clean previous test data
    const existingUsers = await User.find({ email: /@test-phase7\.com$/i });
    const existingIds = existingUsers.map((u) => u._id);
    await ProviderDocument.deleteMany({ user: { $in: existingIds } });
    await ParkingListing.deleteMany({ provider: { $in: existingIds } });
    await ProviderProfile.deleteMany({ user: { $in: existingIds } });
    await User.deleteMany({ email: /@test-phase7\.com$/i });
    console.log('🧹 Cleaned previous Phase 7 test records.\n');

    const password = 'TestPassword123!';

    // Register Provider 1, Provider 2, Finder 1, and create Admin
    const registerUser = async (name, email, role) => {
      const res = await fetch(`${BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = await res.json();
      return { token: data.accessToken, id: data.user.id || data.user._id };
    };

    const provider1 = await registerUser('Paula Provider', 'provider1@test-phase7.com', 'PROVIDER');
    const provider2 = await registerUser('Paul Provider', 'provider2@test-phase7.com', 'PROVIDER');
    const finder1 = await registerUser('Fiona Finder', 'finder1@test-phase7.com', 'FINDER');

    const adminUser = new User({
      name: 'Alex Admin',
      email: 'admin@test-phase7.com',
      password,
      role: 'ADMIN',
      isActive: true,
    });
    await adminUser.save();
    const adminLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@test-phase7.com', password }),
    });
    const adminToken = (await adminLoginRes.json()).accessToken;

    // Create Provider 1 & 2 Profiles (Provider 1 VERIFIED for public listing test, Provider 2 PENDING)
    const profile1 = await new ProviderProfile({
      user: provider1.id,
      phoneNumber: '+919900112233',
      address: '12 MG Road, Bangalore',
      businessName: 'MG Road Parking Hub',
      verificationStatus: 'VERIFIED',
    }).save();

    const profile2 = await new ProviderProfile({
      user: provider2.id,
      phoneNumber: '+919900445566',
      address: '45 Indiranagar, Bangalore',
      businessName: 'Indira Park',
      verificationStatus: 'PENDING',
    }).save();

    // Create Approved Listing for Provider 1
    const listing1 = await new ParkingListing({
      provider: provider1.id,
      title: 'MG Road Secure Basement Parking',
      description: 'Covered and guarded basement parking right off MG Road.',
      parkingType: 'COVERED_PARKING',
      vehicleTypes: ['CAR', 'SUV'],
      address: '12 MG Road',
      city: 'bangalore',
      state: 'Karnataka',
      postalCode: '560001',
      location: { coordinates: [77.605, 12.975] },
      totalSpots: 5,
      availableSpots: 5,
      hourlyRate: 80,
      status: 'APPROVED',
    }).save();
    const listing1Id = listing1._id.toString();

    let uploadedPhotoIds = [];
    let doc1Id = '';

    // ---------------------------------------------------------
    // TEST 1: Provider can upload photos to their own listing
    // ---------------------------------------------------------
    {
      const form = new FormData();
      form.append('photos', new Blob([VALID_JPEG_BUFFER], { type: 'image/jpeg' }), 'spot1.jpg');
      form.append('photos', new Blob([VALID_PNG_BUFFER], { type: 'image/png' }), 'spot2.png');

      const res = await fetch(`${BASE_URL}/provider/listings/${listing1Id}/photos`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${provider1.token}` },
        body: form,
      });
      const data = await res.json();
      uploadedPhotoIds = (data.photos || []).map((p) => p._id);

      const passed =
        res.status === 201 &&
        data.success === true &&
        data.photos.length === 2 &&
        data.photos[0].isPrimary === true &&
        data.photos[1].isPrimary === false;

      recordResult(
        1,
        'Provider can upload photos to their own listing',
        passed,
        `Status: ${res.status}, Photos count: ${data.photos?.length}, First isPrimary: ${data.photos?.[0]?.isPrimary}`
      );
    }

    // ---------------------------------------------------------
    // TEST 2: Provider cannot upload photos to another provider's listing
    // ---------------------------------------------------------
    {
      const form = makeFileForm('photos', VALID_JPEG_BUFFER, 'intruder.jpg', 'image/jpeg');
      const res = await fetch(`${BASE_URL}/provider/listings/${listing1Id}/photos`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${provider2.token}` },
        body: form,
      });
      const data = await res.json();

      recordResult(
        2,
        "Provider cannot upload photos to another provider's listing",
        res.status === 403,
        `Status: ${res.status}, Message: "${data.message}"`
      );
    }

    // ---------------------------------------------------------
    // TEST 3: Invalid file types are rejected
    // ---------------------------------------------------------
    {
      const form = makeFileForm('photos', INVALID_EXE_BUFFER, 'malware.exe', 'application/x-msdownload');
      const res = await fetch(`${BASE_URL}/provider/listings/${listing1Id}/photos`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${provider1.token}` },
        body: form,
      });
      const data = await res.json();

      recordResult(
        3,
        'Invalid file types are rejected',
        res.status === 400 && data.success === false,
        `Status: ${res.status}, Message: "${data.message}"`
      );
    }

    // ---------------------------------------------------------
    // TEST 4: Oversized files are rejected (>5MB listing photo)
    // ---------------------------------------------------------
    {
      const oversizedBuffer = Buffer.concat([
        VALID_JPEG_BUFFER,
        Buffer.alloc(5 * 1024 * 1024 + 1024, 0x00),
      ]);
      const form = makeFileForm('photos', oversizedBuffer, 'huge.jpg', 'image/jpeg');
      const res = await fetch(`${BASE_URL}/provider/listings/${listing1Id}/photos`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${provider1.token}` },
        body: form,
      });
      const data = await res.json();

      recordResult(
        4,
        'Oversized files are rejected',
        res.status === 400 && data.message.includes('5MB'),
        `Status: ${res.status}, Message: "${data.message}"`
      );
    }

    // ---------------------------------------------------------
    // TEST 5: Maximum photo count is enforced (Max 8)
    // ---------------------------------------------------------
    {
      // Currently 2 photos; upload 5 more -> 7 total, then try to upload 2 more -> 9 (>8 rejected)
      const form5 = new FormData();
      for (let i = 0; i < 5; i++) {
        form5.append('photos', new Blob([VALID_JPEG_BUFFER], { type: 'image/jpeg' }), `extra_${i}.jpg`);
      }
      await fetch(`${BASE_URL}/provider/listings/${listing1Id}/photos`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${provider1.token}` },
        body: form5,
      });

      const formOver = new FormData();
      formOver.append('photos', new Blob([VALID_JPEG_BUFFER], { type: 'image/jpeg' }), 'over1.jpg');
      formOver.append('photos', new Blob([VALID_JPEG_BUFFER], { type: 'image/jpeg' }), 'over2.jpg');
      const res = await fetch(`${BASE_URL}/provider/listings/${listing1Id}/photos`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${provider1.token}` },
        body: formOver,
      });
      const data = await res.json();

      recordResult(
        5,
        'Maximum photo count is enforced',
        res.status === 400 && data.message.includes('Maximum 8 photos'),
        `Status: ${res.status}, Message: "${data.message}"`
      );
    }

    // ---------------------------------------------------------
    // TEST 6: Provider can delete their own photo
    // ---------------------------------------------------------
    {
      const photoToDelete = uploadedPhotoIds[1];
      const res = await fetch(`${BASE_URL}/provider/listings/${listing1Id}/photos/${photoToDelete}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${provider1.token}` },
      });
      const data = await res.json();

      recordResult(
        6,
        'Provider can delete their own photo',
        res.status === 200 && data.photos.length === 6,
        `Status: ${res.status}, Remaining photos: ${data.photos?.length}`
      );
    }

    // ---------------------------------------------------------
    // TEST 7: Provider cannot delete another provider's photo
    // ---------------------------------------------------------
    {
      const targetPhoto = uploadedPhotoIds[0];
      const res = await fetch(`${BASE_URL}/provider/listings/${listing1Id}/photos/${targetPhoto}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${provider2.token}` },
      });

      recordResult(
        7,
        "Provider cannot delete another provider's photo",
        res.status === 403,
        `Status: ${res.status} (expected 403)`
      );
    }

    // ---------------------------------------------------------
    // TEST 8: Primary photo selection works
    // ---------------------------------------------------------
    {
      const listingNow = await ParkingListing.findById(listing1Id);
      const secondPhotoId = listingNow.photos[1]._id.toString();

      const res = await fetch(
        `${BASE_URL}/provider/listings/${listing1Id}/photos/${secondPhotoId}/primary`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${provider1.token}` },
        }
      );
      const data = await res.json();
      const updatedPrimary = data.photos.find((p) => p.isPrimary);

      recordResult(
        8,
        'Primary photo selection works',
        res.status === 200 && updatedPrimary?._id === secondPhotoId,
        `Status: ${res.status}, New Primary ID: ${updatedPrimary?._id}`
      );
    }

    // ---------------------------------------------------------
    // TEST 9: Deleting the primary photo handles the replacement correctly
    // ---------------------------------------------------------
    {
      const listingNow = await ParkingListing.findById(listing1Id);
      const currentPrimaryId = listingNow.photos.find((p) => p.isPrimary)._id.toString();

      const res = await fetch(
        `${BASE_URL}/provider/listings/${listing1Id}/photos/${currentPrimaryId}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${provider1.token}` },
        }
      );
      const data = await res.json();
      const newPrimary = data.photos.find((p) => p.isPrimary);

      recordResult(
        9,
        'Deleting the primary photo handles the replacement correctly',
        res.status === 200 && Boolean(newPrimary) && newPrimary._id !== currentPrimaryId,
        `Status: ${res.status}, Promoted Primary ID: ${newPrimary?._id}`
      );
    }

    // ---------------------------------------------------------
    // TEST 10: Public listing responses expose appropriate photo URLs
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/listings/${listing1Id}`);
      const data = await res.json();
      const photos = data.listing?.photos || [];

      const passed =
        res.status === 200 &&
        photos.length > 0 &&
        photos.every((p) => typeof p.secureUrl === 'string' && p.secureUrl.startsWith('https://'));

      recordResult(
        10,
        'Public listing responses expose appropriate photo URLs',
        passed,
        `Status: ${res.status}, Photo URLs exposed: ${photos.length}`
      );
    }

    // ---------------------------------------------------------
    // TEST 11: Provider can upload a verification document
    // ---------------------------------------------------------
    {
      const form = makeFileForm('document', VALID_PDF_BUFFER, 'govt_id.pdf', 'application/pdf', {
        documentType: 'GOVERNMENT_ID',
      });
      const res = await fetch(`${BASE_URL}/provider/documents`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${provider2.token}` },
        body: form,
      });
      const data = await res.json();
      doc1Id = data.document?._id;

      const passed =
        res.status === 201 &&
        data.document?.verificationStatus === 'PENDING' &&
        data.document?.cloudinaryPublicId === undefined; // Never expose raw publicId!

      recordResult(
        11,
        'Provider can upload a verification document',
        passed,
        `Status: ${res.status}, Doc ID: ${doc1Id}, PublicId Hidden: ${
          data.document?.cloudinaryPublicId === undefined
        }`
      );
    }

    // ---------------------------------------------------------
    // TEST 12: Provider cannot access another provider's document
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/provider/documents/${doc1Id}/access`, {
        headers: { Authorization: `Bearer ${provider1.token}` },
      });

      recordResult(
        12,
        "Provider cannot access another provider's document",
        res.status === 403,
        `Status: ${res.status} (expected 403)`
      );
    }

    // ---------------------------------------------------------
    // TEST 13: Finder cannot access provider documents
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/provider/documents`, {
        headers: { Authorization: `Bearer ${finder1.token}` },
      });

      recordResult(
        13,
        'Finder cannot access provider documents',
        res.status === 403,
        `Status: ${res.status} (expected 403)`
      );
    }

    // ---------------------------------------------------------
    // TEST 14: Finder cannot access admin document APIs
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/admin/documents/pending`, {
        headers: { Authorization: `Bearer ${finder1.token}` },
      });

      recordResult(
        14,
        'Finder cannot access admin document APIs',
        res.status === 403,
        `Status: ${res.status} (expected 403)`
      );
    }

    // ---------------------------------------------------------
    // TEST 15: Only ADMIN can approve or reject documents
    // ---------------------------------------------------------
    {
      // Provider attempting to approve their own document
      const provApproveRes = await fetch(`${BASE_URL}/admin/documents/${doc1Id}/approve`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${provider2.token}` },
      });

      // Admin rejecting document with reason
      const adminRejectRes = await fetch(`${BASE_URL}/admin/documents/${doc1Id}/reject`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ reason: 'Document edges are cropped and unreadable' }),
      });
      const rejectData = await adminRejectRes.json();

      recordResult(
        15,
        'Only ADMIN can approve or reject documents',
        provApproveRes.status === 403 &&
          adminRejectRes.status === 200 &&
          rejectData.document?.verificationStatus === 'REJECTED',
        `Provider attempt: ${provApproveRes.status}, Admin reject: ${adminRejectRes.status}`
      );
    }

    // ---------------------------------------------------------
    // TEST 16: Rejected documents can be replaced
    // ---------------------------------------------------------
    {
      const form = makeFileForm('document', VALID_PNG_BUFFER, 'clear_govt_id.png', 'image/png');
      const res = await fetch(`${BASE_URL}/provider/documents/${doc1Id}/replace`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${provider2.token}` },
        body: form,
      });
      const data = await res.json();

      recordResult(
        16,
        'Rejected documents can be replaced',
        res.status === 200 &&
          data.document?.verificationStatus === 'PENDING' &&
          data.document?.originalFilename === 'clear_govt_id.png',
        `Status: ${res.status}, New Status: ${data.document?.verificationStatus}`
      );
    }

    // ---------------------------------------------------------
    // TEST 17: Document approval does not automatically verify a provider
    // ---------------------------------------------------------
    {
      const approveRes = await fetch(`${BASE_URL}/admin/documents/${doc1Id}/approve`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ note: 'Clear scan verified' }),
      });

      const updatedProfile2 = await ProviderProfile.findById(profile2._id);

      recordResult(
        17,
        'Document approval does not automatically verify a provider',
        approveRes.status === 200 && updatedProfile2.verificationStatus === 'PENDING',
        `Document Approved: ${approveRes.status === 200}, ProviderProfile Status: ${
          updatedProfile2.verificationStatus
        }`
      );
    }

    // ---------------------------------------------------------
    // TEST 18: Document metadata is not exposed in public listing responses
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/listings`);
      const data = await res.json();
      const serialized = JSON.stringify(data.listings || []);

      const leaksDocumentData =
        serialized.includes('provider-documents') ||
        serialized.includes('cloudinaryPublicId') ||
        serialized.includes('GOVERNMENT_ID');

      recordResult(
        18,
        'Document metadata is not exposed in public listing responses',
        res.status === 200 && !leaksDocumentData,
        `Public listings clean: ${!leaksDocumentData}`
      );
    }

    // ---------------------------------------------------------
    // TEST 19: Unauthorized users cannot access private document URLs
    // ---------------------------------------------------------
    {
      const unauthRes = await fetch(`${BASE_URL}/provider/documents/${doc1Id}/access`);
      const otherAdminAccessByFinder = await fetch(`${BASE_URL}/admin/documents/${doc1Id}/access`, {
        headers: { Authorization: `Bearer ${finder1.token}` },
      });
      const validAdminAccess = await fetch(`${BASE_URL}/admin/documents/${doc1Id}/access`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const accessData = await validAdminAccess.json();

      recordResult(
        19,
        'Unauthorized users cannot access private document URLs',
        unauthRes.status === 401 &&
          otherAdminAccessByFinder.status === 403 &&
          validAdminAccess.status === 200 &&
          Boolean(accessData.signedUrl),
        `Unauth: ${unauthRes.status}, Finder: ${otherAdminAccessByFinder.status}, Admin Signed URL: ${Boolean(
          accessData.signedUrl
        )}`
      );
    }

    // ---------------------------------------------------------
    // TEST 20: Cloudinary upload failures are handled correctly
    // ---------------------------------------------------------
    {
      mockState.shouldFailUpload = true;
      const beforeDocsCount = await ProviderDocument.countDocuments({ user: provider2.id });

      const form = makeFileForm('document', VALID_PDF_BUFFER, 'fail_test.pdf', 'application/pdf', {
        documentType: 'ADDRESS_PROOF',
      });
      const res = await fetch(`${BASE_URL}/provider/documents`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${provider2.token}` },
        body: form,
      });

      const afterDocsCount = await ProviderDocument.countDocuments({ user: provider2.id });
      mockState.shouldFailUpload = false;

      recordResult(
        20,
        'Cloudinary upload failures are handled correctly',
        res.status === 502 && beforeDocsCount === afterDocsCount,
        `Status: ${res.status}, DB record leaked: ${beforeDocsCount !== afterDocsCount}`
      );
    }

    // ---------------------------------------------------------
    // TEST 21: Failed database writes trigger appropriate upload cleanup
    // ---------------------------------------------------------
    {
      const deletedCountBefore = mockState.deletedAssets.length;
      const origSave = ProviderDocument.prototype.save;
      ProviderDocument.prototype.save = async function () {
        throw new Error('Simulated MongoDB write failure');
      };

      const form = makeFileForm('document', VALID_PDF_BUFFER, 'db_fail.pdf', 'application/pdf', {
        documentType: 'BUSINESS_REGISTRATION',
      });
      const res = await fetch(`${BASE_URL}/provider/documents`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${provider2.token}` },
        body: form,
      });

      ProviderDocument.prototype.save = origSave;
      const deletedCountAfter = mockState.deletedAssets.length;

      recordResult(
        21,
        'Failed database writes trigger appropriate upload cleanup',
        res.status === 500 && deletedCountAfter > deletedCountBefore,
        `Status: ${res.status}, Rollback cleanup triggered: ${deletedCountAfter > deletedCountBefore}`
      );
    }

    // ---------------------------------------------------------
    // TEST 22: Document review history is recorded correctly
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/admin/documents/${doc1Id}/history`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      const history = data.reviewHistory || [];

      // Expected entries: PENDING (initial), REJECTED, PENDING (replaced), APPROVED
      const statuses = history.map((h) => h.status);
      const passed =
        res.status === 200 &&
        history.length === 4 &&
        statuses[0] === 'PENDING' &&
        statuses[1] === 'REJECTED' &&
        statuses[2] === 'PENDING' &&
        statuses[3] === 'APPROVED';

      recordResult(
        22,
        'Document review history is recorded correctly',
        passed,
        `History length: ${history.length}, Trail: [${statuses.join(' -> ')}]`
      );
    }

    // Cleanup test records
    const usersToDelete = await User.find({ email: /@test-phase7\.com$/i });
    const idsToDelete = usersToDelete.map((u) => u._id);
    await ProviderDocument.deleteMany({ user: { $in: idsToDelete } });
    await ParkingListing.deleteMany({ provider: { $in: idsToDelete } });
    await ProviderProfile.deleteMany({ user: { $in: idsToDelete } });
    await User.deleteMany({ email: /@test-phase7\.com$/i });
    console.log('\n🧹 Phase 7 test records cleaned up successfully.');
  } catch (error) {
    console.error('\n❌ Unhandled test runner error:', error);
  } finally {
    cloudinaryService.setMockAdapter(null);
    server.close();
    await mongoose.disconnect();
    console.log('🏁 Test server and DB connection closed.\n');
  }

  const allPassed = results.length === 22 && results.every((r) => r.passed);
  console.log('======================================================');
  console.log(`📊 FINAL RESULT: ${results.filter((r) => r.passed).length}/${results.length} TESTS PASSED`);
  console.log('======================================================\n');

  if (!allPassed) {
    process.exit(1);
  }
}

runPhase7Tests();

