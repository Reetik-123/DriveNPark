import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import app from '../src/app.js';
import User from '../src/models/User.js';

const TEST_PORT = 5002;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}/api/auth`;

// Helper to extract cookie from set-cookie header
const extractRefreshTokenCookie = (setCookieHeader) => {
  if (!setCookieHeader) return null;
  const match = setCookieHeader.match(/refreshToken=([^;]+)/);
  return match ? match[1] : null;
};

async function runTestSuite() {
  console.log('\n======================================================');
  console.log('🧪 STARTING PHASE 3: AUTH & AUTHORIZATION TEST SUITE');
  console.log('======================================================\n');

  // 1. Connect to MongoDB Atlas
  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: 'drivenpark',
  });
  console.log('✅ Connected to MongoDB Atlas for testing.');

  // Clean previous test accounts
  await User.deleteMany({ email: /@test-drivenpark\.com$/i });
  console.log('🧹 Cleaned previous test user records.\n');

  // 2. Start Test Server on 5002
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
    const finderEmail = 'finder_test@test-drivenpark.com';
    const providerEmail = 'provider_test@test-drivenpark.com';
    const adminEmail = 'admin_direct@test-drivenpark.com';
    const testPassword = 'Password123!';

    let finderAccessToken = '';
    let finderRefreshToken = '';
    let finderUserId = '';

    let providerAccessToken = '';

    // ---------------------------------------------------------
    // TEST 1: Successful FINDER registration
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Jane Finder',
          email: finderEmail,
          password: testPassword,
          role: 'FINDER',
        }),
      });
      const data = await res.json();
      const setCookie = res.headers.get('set-cookie');
      finderRefreshToken = extractRefreshTokenCookie(setCookie);

      const passed =
        res.status === 201 &&
        data.success === true &&
        data.user.role === 'FINDER' &&
        Boolean(data.accessToken) &&
        Boolean(finderRefreshToken) &&
        data.user.password === undefined;

      if (passed) {
        finderAccessToken = data.accessToken;
        finderUserId = data.user.id || data.user._id;
      }

      recordResult(
        1,
        'Successful FINDER registration',
        passed,
        `Status: ${res.status}, Role: ${data.user?.role}, AccessToken: ${Boolean(finderAccessToken)}, CookieSet: ${Boolean(finderRefreshToken)}`
      );
    }

    // ---------------------------------------------------------
    // TEST 2: Successful PROVIDER registration
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Bob Provider',
          email: providerEmail,
          password: testPassword,
          role: 'PROVIDER',
        }),
      });
      const data = await res.json();
      const passed =
        res.status === 201 &&
        data.success === true &&
        data.user.role === 'PROVIDER' &&
        Boolean(data.accessToken);

      if (passed) {
        providerAccessToken = data.accessToken;
      }

      recordResult(
        2,
        'Successful PROVIDER registration',
        passed,
        `Status: ${res.status}, Role: ${data.user?.role}, AccessToken: ${Boolean(providerAccessToken)}`
      );
    }

    // ---------------------------------------------------------
    // TEST 3: ADMIN registration rejection
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Attacker Admin',
          email: 'attacker_admin@test-drivenpark.com',
          password: testPassword,
          role: 'ADMIN',
        }),
      });
      const data = await res.json();
      const passed =
        res.status === 400 &&
        data.success === false &&
        data.message.includes('Public registration as ADMIN is strictly prohibited');

      recordResult(
        3,
        'ADMIN registration rejection',
        passed,
        `Status: ${res.status}, Message: "${data.message}"`
      );
    }

    // ---------------------------------------------------------
    // TEST 4: Duplicate email rejection
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Duplicate Jane',
          email: finderEmail,
          password: testPassword,
          role: 'FINDER',
        }),
      });
      const data = await res.json();
      const passed =
        res.status === 409 &&
        data.success === false &&
        data.message.includes('already registered');

      recordResult(
        4,
        'Duplicate email rejection',
        passed,
        `Status: ${res.status}, Message: "${data.message}"`
      );
    }

    // ---------------------------------------------------------
    // TEST 5: Successful login
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: finderEmail,
          password: testPassword,
        }),
      });
      const data = await res.json();
      const setCookie = res.headers.get('set-cookie');
      const loginRefresh = extractRefreshTokenCookie(setCookie);

      const passed =
        res.status === 200 &&
        data.success === true &&
        Boolean(data.accessToken) &&
        Boolean(loginRefresh) &&
        data.user.email === finderEmail;

      if (passed) {
        finderAccessToken = data.accessToken;
        finderRefreshToken = loginRefresh;
      }

      recordResult(
        5,
        'Successful login',
        passed,
        `Status: ${res.status}, Email: ${data.user?.email}, NewAccessToken: ${Boolean(data.accessToken)}`
      );
    }

    // ---------------------------------------------------------
    // TEST 6: Incorrect password rejection
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: finderEmail,
          password: 'CompletelyWrongPassword123!',
        }),
      });
      const data = await res.json();
      const passed =
        res.status === 401 &&
        data.success === false &&
        data.message === 'Invalid email or password.';

      recordResult(
        6,
        'Incorrect password rejection',
        passed,
        `Status: ${res.status}, Message: "${data.message}"`
      );
    }

    // ---------------------------------------------------------
    // TEST 7: Accessing /api/auth/me with a valid token
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/me`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${finderAccessToken}`,
        },
      });
      const data = await res.json();
      const passed =
        res.status === 200 &&
        data.success === true &&
        data.user.email === finderEmail &&
        data.user.password === undefined &&
        data.user.refreshTokens === undefined;

      recordResult(
        7,
        'Accessing /api/auth/me with a valid token',
        passed,
        `Status: ${res.status}, User: ${data.user?.name} (${data.user?.email}), Role: ${data.user?.role}`
      );
    }

    // ---------------------------------------------------------
    // TEST 8: Accessing /api/auth/me without a token
    // ---------------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/me`, {
        method: 'GET',
      });
      const data = await res.json();
      const passed =
        res.status === 401 &&
        data.success === false &&
        data.message.includes('missing or malformed');

      recordResult(
        8,
        'Accessing /api/auth/me without a token',
        passed,
        `Status: ${res.status}, Message: "${data.message}"`
      );
    }

    // ---------------------------------------------------------
    // TEST 9: Refresh-token rotation
    // ---------------------------------------------------------
    let rotatedRefreshToken = '';
    let rotatedAccessToken = '';
    {
      const res = await fetch(`${BASE_URL}/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `refreshToken=${finderRefreshToken}`,
        },
        body: JSON.stringify({ refreshToken: finderRefreshToken }),
      });
      const data = await res.json();
      const setCookie = res.headers.get('set-cookie');
      rotatedRefreshToken = extractRefreshTokenCookie(setCookie) || data.refreshToken;
      rotatedAccessToken = data.accessToken;

      const isRotated =
        rotatedRefreshToken && rotatedRefreshToken !== finderRefreshToken;

      // Verify that using old consumed refresh token now fails (token reuse / invalid)
      const reuseRes = await fetch(`${BASE_URL}/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `refreshToken=${finderRefreshToken}`,
        },
        body: JSON.stringify({ refreshToken: finderRefreshToken }),
      });

      const passed =
        res.status === 200 &&
        data.success === true &&
        Boolean(rotatedAccessToken) &&
        Boolean(isRotated) &&
        (reuseRes.status === 401 || reuseRes.status === 403);

      recordResult(
        9,
        'Refresh-token rotation',
        passed,
        `Status: ${res.status}, Token rotated: ${isRotated}, Old token reuse rejected: ${reuseRes.status}`
      );
    }

    // ---------------------------------------------------------
    // TEST 10: Logout and refresh-token revocation
    // ---------------------------------------------------------
    {
      // Call logout with the rotated token
      const res = await fetch(`${BASE_URL}/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `refreshToken=${rotatedRefreshToken}`,
        },
        body: JSON.stringify({ refreshToken: rotatedRefreshToken }),
      });
      const data = await res.json();
      const setCookie = res.headers.get('set-cookie') || '';
      const cookieCleared =
        setCookie.includes('refreshToken=;') ||
        setCookie.includes('Expires=') ||
        setCookie.includes('Max-Age=0');

      // Attempt to refresh with the logged out token must fail
      const attemptRes = await fetch(`${BASE_URL}/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `refreshToken=${rotatedRefreshToken}`,
        },
        body: JSON.stringify({ refreshToken: rotatedRefreshToken }),
      });

      const passed =
        res.status === 200 &&
        data.success === true &&
        attemptRes.status === 401;

      recordResult(
        10,
        'Logout and refresh-token revocation',
        passed,
        `Logout status: ${res.status}, Cleared cookie: ${Boolean(setCookie)}, Revoked token rejected: ${attemptRes.status}`
      );
    }

    // ---------------------------------------------------------
    // TEST 11: Role-based access restrictions
    // ---------------------------------------------------------
    {
      // Log finder back in to get a fresh valid token
      const loginRes = await fetch(`${BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: finderEmail,
          password: testPassword,
        }),
      });
      const loginData = await loginRes.json();
      const currentFinderToken = loginData.accessToken;

      // 11a: Finder trying to access ADMIN route -> 403
      const finderOnAdminRes = await fetch(`${BASE_URL}/test-role/admin`, {
        headers: { Authorization: `Bearer ${currentFinderToken}` },
      });

      // 11b: Finder trying to access PROVIDER route -> 403
      const finderOnProviderRes = await fetch(
        `${BASE_URL}/test-role/provider`,
        {
          headers: { Authorization: `Bearer ${currentFinderToken}` },
        }
      );

      // 11c: Provider accessing PROVIDER route -> 200
      const providerOnProviderRes = await fetch(
        `${BASE_URL}/test-role/provider`,
        {
          headers: { Authorization: `Bearer ${providerAccessToken}` },
        }
      );

      // 11d: Create an ADMIN user directly in DB to verify ADMIN authorization
      const adminUser = new User({
        name: 'Super Admin',
        email: adminEmail,
        password: testPassword,
        role: 'ADMIN',
        isActive: true,
      });
      await adminUser.save();

      const adminLoginRes = await fetch(`${BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: adminEmail,
          password: testPassword,
        }),
      });
      const adminLoginData = await adminLoginRes.json();
      const adminToken = adminLoginData.accessToken;

      const adminOnAdminRes = await fetch(`${BASE_URL}/test-role/admin`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      const passed =
        finderOnAdminRes.status === 403 &&
        finderOnProviderRes.status === 403 &&
        providerOnProviderRes.status === 200 &&
        adminOnAdminRes.status === 200;

      recordResult(
        11,
        'Role-based access restrictions',
        passed,
        `Finder on Admin: ${finderOnAdminRes.status} (expected 403), Finder on Provider: ${finderOnProviderRes.status} (expected 403), Provider on Provider: ${providerOnProviderRes.status} (expected 200), Admin on Admin: ${adminOnAdminRes.status} (expected 200)`
      );
    }

    // ---------------------------------------------------------
    // TEST 12: Inactive account rejection
    // ---------------------------------------------------------
    {
      // Deactivate the finder user in database
      await User.findByIdAndUpdate(finderUserId, { isActive: false });

      // 12a: Inactive user attempting login -> 403
      const loginRes = await fetch(`${BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: finderEmail,
          password: testPassword,
        }),
      });
      const loginData = await loginRes.json();

      // 12b: Inactive user attempting to access /me with old token -> 403
      const meRes = await fetch(`${BASE_URL}/me`, {
        headers: { Authorization: `Bearer ${finderAccessToken}` },
      });
      const meData = await meRes.json();

      const passed =
        loginRes.status === 403 &&
        loginData.message.includes('deactivated') &&
        meRes.status === 403 &&
        meData.message.includes('inactive');

      recordResult(
        12,
        'Inactive account rejection',
        passed,
        `Login status: ${loginRes.status} ("${loginData.message}"), /me status: ${meRes.status} ("${meData.message}")`
      );
    }

    // Clean up test data
    await User.deleteMany({ email: /@test-drivenpark\.com$/i });
    console.log('\n🧹 Test users cleaned up successfully.');

  } catch (error) {
    console.error('\n❌ Unhandled test runner error:', error);
  } finally {
    server.close();
    await mongoose.disconnect();
    console.log('🏁 Test server and DB connection closed.\n');
  }

  // Final Summary
  const allPassed = results.every((r) => r.passed);
  console.log('======================================================');
  console.log(`📊 FINAL RESULT: ${results.filter((r) => r.passed).length}/${results.length} TESTS PASSED`);
  console.log('======================================================\n');

  if (!allPassed) {
    process.exit(1);
  }
}

runTestSuite();

