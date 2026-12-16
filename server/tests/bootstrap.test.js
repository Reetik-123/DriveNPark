import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '../.env');
dotenv.config({ path: envPath });

import User from '../src/models/User.js';

const BOOTSTRAP_SCRIPT = path.resolve(__dirname, '../scripts/bootstrap-admin.js');

async function runBootstrapTests() {
  console.log('\n======================================================');
  console.log('🧪 TESTING SECURE ADMIN BOOTSTRAP UTILITY');
  console.log('======================================================\n');

  await mongoose.connect(process.env.MONGODB_URI, { dbName: 'drivenpark' });
  console.log('✅ Connected to MongoDB for bootstrap test verification.');

  // Clean test bootstrap users
  await User.deleteMany({ email: /@test-bootstrap\.com$/i });

  const results = [];
  const recordResult = (num, name, passed, details = '') => {
    results.push({ num, name, passed, details });
    const icon = passed ? '✅' : '❌';
    console.log(`${icon} Test ${num}: ${name}`);
    if (details) console.log(`   └─ ${details}`);
  };

  try {
    // ---------------------------------------------------------
    // TEST 1: Rejects invalid email format
    // ---------------------------------------------------------
    {
      let failedAsExpected = false;
      let stderrOutput = '';
      try {
        await execFileAsync('node', [BOOTSTRAP_SCRIPT, '--email', 'invalid-email', '--password', 'Secret123!']);
      } catch (err) {
        failedAsExpected = err.code === 1;
        stderrOutput = err.stderr || err.stdout;
      }
      recordResult(
        1,
        'Rejects invalid email format',
        failedAsExpected && stderrOutput.includes('A valid email address is required'),
        `Exit code: 1, Error captured: ${stderrOutput.includes('valid email')}`
      );
    }

    // ---------------------------------------------------------
    // TEST 2: Rejects password shorter than 6 characters
    // ---------------------------------------------------------
    {
      let failedAsExpected = false;
      let stderrOutput = '';
      try {
        await execFileAsync('node', [BOOTSTRAP_SCRIPT, '--email', 'admin@test-bootstrap.com', '--password', '123']);
      } catch (err) {
        failedAsExpected = err.code === 1;
        stderrOutput = err.stderr || err.stdout;
      }
      recordResult(
        2,
        'Rejects password shorter than 6 characters',
        failedAsExpected && stderrOutput.includes('at least 6 characters long'),
        `Exit code: 1, Error captured: ${stderrOutput.includes('at least 6')}`
      );
    }

    // ---------------------------------------------------------
    // TEST 3: Creates new ADMIN account and hashes password with bcrypt
    // ---------------------------------------------------------
    const testAdminEmail = 'newadmin@test-bootstrap.com';
    const testAdminPassword = 'StrongAdminPassword123!';
    {
      const { stdout } = await execFileAsync('node', [
        BOOTSTRAP_SCRIPT,
        '--email', testAdminEmail,
        '--password', testAdminPassword,
        '--name', 'Bootstrap Lead Admin',
      ]);

      const createdUser = await User.findOne({ email: testAdminEmail }).select('+password');
      const isPasswordHashed = Boolean(createdUser && createdUser.password.startsWith('$2'));
      const isPasswordValid = Boolean(createdUser && await bcrypt.compare(testAdminPassword, createdUser.password));
      const passed =
        Boolean(createdUser) &&
        createdUser.role === 'ADMIN' &&
        createdUser.name === 'Bootstrap Lead Admin' &&
        createdUser.isActive === true &&
        isPasswordHashed &&
        isPasswordValid;

      recordResult(
        3,
        'Creates new ADMIN account and hashes password with bcrypt',
        passed,
        `Role: ${createdUser?.role}, Bcrypt Hash Prefix: ${createdUser?.password?.substring(0, 7)}, Match: ${isPasswordValid}`
      );
    }

    // ---------------------------------------------------------
    // TEST 4: Promotes existing FINDER user to ADMIN without creating duplicate
    // ---------------------------------------------------------
    const existingFinderEmail = 'user_to_promote@test-bootstrap.com';
    const finderOriginalPassword = 'OriginalFinderPassword123!';
    const promotedNewPassword = 'PromotedAdminPassword123!';
    {
      // Create initial FINDER account
      const finder = new User({
        name: 'Regular Driver',
        email: existingFinderEmail,
        password: finderOriginalPassword,
        role: 'FINDER',
        isActive: true,
      });
      await finder.save();

      // Run bootstrap on the same email with new password
      await execFileAsync('node', [
        BOOTSTRAP_SCRIPT,
        '--email', existingFinderEmail,
        '--password', promotedNewPassword,
        '--name', 'Promoted Admin',
      ]);

      const matchingUsers = await User.find({ email: existingFinderEmail }).select('+password');
      const isSingleDocument = matchingUsers.length === 1;
      const promotedUser = matchingUsers[0];
      const isNewPasswordValid = await bcrypt.compare(promotedNewPassword, promotedUser.password);

      const passed =
        isSingleDocument &&
        promotedUser.role === 'ADMIN' &&
        promotedUser.name === 'Promoted Admin' &&
        promotedUser.isActive === true &&
        isNewPasswordValid;

      recordResult(
        4,
        'Promotes existing user to ADMIN without duplicate document',
        passed,
        `Total docs: ${matchingUsers.length}, New Role: ${promotedUser?.role}, Password Updated: ${isNewPasswordValid}`
      );
    }

    // ---------------------------------------------------------
    // TEST 5: Idempotency on existing ADMIN account
    // ---------------------------------------------------------
    {
      const initialCount = await User.countDocuments({ email: testAdminEmail });
      await execFileAsync('node', [
        BOOTSTRAP_SCRIPT,
        '--email', testAdminEmail,
        '--password', 'AnotherPassword123!',
      ]);
      const postCount = await User.countDocuments({ email: testAdminEmail });
      const updatedAdmin = await User.findOne({ email: testAdminEmail }).select('+password');
      const passwordUpdated = await bcrypt.compare('AnotherPassword123!', updatedAdmin.password);

      const passed = initialCount === 1 && postCount === 1 && updatedAdmin.role === 'ADMIN' && passwordUpdated;

      recordResult(
        5,
        'Idempotent on existing ADMIN account without duplication',
        passed,
        `Doc count before: ${initialCount}, after: ${postCount}, Password updated: ${passwordUpdated}`
      );
    }

    // Cleanup test records
    await User.deleteMany({ email: /@test-bootstrap\.com$/i });
    console.log('\n🧹 Test records cleaned up successfully.');

  } catch (err) {
    console.error('❌ Test error:', err);
  } finally {
    await mongoose.disconnect();
    console.log('🏁 Test connection closed.\n');
  }

  const allPassed = results.length === 5 && results.every((r) => r.passed);
  console.log('======================================================');
  console.log(`📊 FINAL RESULT: ${results.filter((r) => r.passed).length}/${results.length} TESTS PASSED`);
  console.log('======================================================\n');

  if (!allPassed) {
    process.exit(1);
  }
}

runBootstrapTests();

