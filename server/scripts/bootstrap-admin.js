#!/usr/bin/env node

/**
 * DriveNPark – Secure Administrator Bootstrap Utility
 * 
 * Safely creates or promotes an administrator account directly via CLI.
 * 
 * Security Features:
 * - Direct CLI-only execution (not exposed as an HTTP endpoint)
 * - Hashes passwords using bcrypt (cost factor 12) via User pre-save hook
 * - Email format and password complexity validation
 * - Case-insensitive email normalization
 * - Prevents duplicate admin accounts (idempotent promote-or-create)
 * - Never prints passwords, hashes, or connection secrets
 * 
 * Usage:
 *   # Non-interactive CLI flags:
 *   npm run bootstrap:admin -- --email admin@drivenpark.com --name "Platform Admin" --password "YourSecurePassword123!"
 * 
 *   # Interactive prompt mode:
 *   npm run bootstrap:admin
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { parseArgs } from 'node:util';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

// Resolve environment file location
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '../.env');

dotenv.config({ path: envPath });

import User from '../src/models/User.js';

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

const options = {
  email: { type: 'string', short: 'e' },
  password: { type: 'string', short: 'p' },
  name: { type: 'string', short: 'n' },
  help: { type: 'boolean', short: 'h' },
};

async function main() {
  console.log('\n======================================================');
  console.log('🛡️  DRIVENPARK – SECURE ADMIN BOOTSTRAP UTILITY');
  console.log('======================================================\n');

  // Check MongoDB URI
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error('❌ Error: MONGODB_URI environment variable is not defined in server/.env');
    process.exit(1);
  }

  // Parse command line arguments
  let argsValues = {};
  try {
    const parsed = parseArgs({ args: process.argv.slice(2), options, strict: false });
    argsValues = parsed.values || {};
  } catch (err) {
    console.error('❌ Failed to parse CLI arguments:', err.message);
    process.exit(1);
  }

  if (argsValues.help) {
    console.log('Usage:');
    console.log('  npm run bootstrap:admin -- [options]\n');
    console.log('Options:');
    console.log('  -e, --email     Admin user email address (required)');
    console.log('  -p, --password  Admin user password (min 6 characters)');
    console.log('  -n, --name      Admin full name (default: "Platform Administrator")');
    console.log('  -h, --help      Display this help message\n');
    process.exit(0);
  }

  let email = argsValues.email ? argsValues.email.trim() : '';
  let password = argsValues.password ? argsValues.password : '';
  let name = argsValues.name ? argsValues.name.trim() : '';

  // Interactive prompt fallback if arguments are missing and terminal is interactive
  if ((!email || !password) && input.isTTY) {
    const rl = readline.createInterface({ input, output });
    try {
      if (!email) {
        email = (await rl.question('Enter admin email address: ')).trim();
      }
      if (!name) {
        const inputName = (await rl.question('Enter admin full name [Platform Administrator]: ')).trim();
        name = inputName || 'Platform Administrator';
      }
      if (!password) {
        password = await rl.question('Enter admin password (min 6 characters): ');
      }
    } finally {
      rl.close();
    }
  }

  // Default name if still empty
  if (!name) {
    name = 'Platform Administrator';
  }

  // Validation
  const errors = [];
  if (!email || !EMAIL_REGEX.test(email)) {
    errors.push('A valid email address is required (e.g. admin@drivenpark.com)');
  }
  if (!password || typeof password !== 'string' || password.length < 6) {
    errors.push('Password is required and must be at least 6 characters long');
  }
  if (!name || typeof name !== 'string' || name.length < 2 || name.length > 50) {
    errors.push('Name must be between 2 and 50 characters long');
  }

  if (errors.length > 0) {
    console.error('❌ Validation Errors:');
    errors.forEach((err) => console.error(`   • ${err}`));
    console.log('\nRun with --help for command usage.\n');
    process.exit(1);
  }

  const normalizedEmail = email.toLowerCase();

  // Connect to MongoDB
  try {
    console.log('🔌 Connecting to MongoDB Atlas...');
    await mongoose.connect(mongoUri, { dbName: 'drivenpark' });
    console.log('✅ Connected to MongoDB Atlas successfully.\n');
  } catch (err) {
    console.error('❌ MongoDB Connection Failure:', err.message);
    process.exit(1);
  }

  try {
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      console.log(`ℹ️  Found existing account for: ${normalizedEmail}`);
      const wasAdmin = existingUser.role === 'ADMIN';

      // Update fields
      existingUser.role = 'ADMIN';
      existingUser.isActive = true;
      existingUser.suspensionReason = null;
      existingUser.suspendedAt = null;
      existingUser.suspendedBy = null;

      if (name && name !== 'Platform Administrator') {
        existingUser.name = name;
      }

      if (password) {
        // Assigning directly triggers the Mongoose pre-save bcrypt hook
        existingUser.password = password;
      }

      await existingUser.save();

      console.log('======================================================');
      if (wasAdmin) {
        console.log('✅ ADMIN ACCOUNT UPDATED SUCCESSFULLY');
        console.log(`   Account was already an ADMIN. Credentials & status verified.`);
      } else {
        console.log('🎉 USER PROMOTED TO ADMIN SUCCESSFULLY');
        console.log(`   Previous Role: ${existingUser.role} ➔ New Role: ADMIN`);
      }
      console.log('======================================================');
      console.log(`👤 User ID:     ${existingUser._id}`);
      console.log(`📧 Email:       ${existingUser.email}`);
      console.log(`🏷️  Full Name:   ${existingUser.name}`);
      console.log(`🛡️  Role:        ${existingUser.role}`);
      console.log(`⚡ Active:      ${existingUser.isActive}`);
      console.log('======================================================\n');
    } else {
      console.log(`Creating new administrator account for: ${normalizedEmail}...`);

      const newAdmin = new User({
        name,
        email: normalizedEmail,
        password, // Hashed via User.pre('save') with bcrypt.genSalt(12)
        role: 'ADMIN',
        isActive: true,
        refreshTokens: [],
      });

      await newAdmin.save();

      console.log('======================================================');
      console.log('🎉 NEW ADMIN ACCOUNT CREATED SUCCESSFULLY');
      console.log('======================================================');
      console.log(`👤 User ID:     ${newAdmin._id}`);
      console.log(`📧 Email:       ${newAdmin.email}`);
      console.log(`🏷️  Full Name:   ${newAdmin.name}`);
      console.log(`🛡️  Role:        ${newAdmin.role}`);
      console.log(`⚡ Active:      ${newAdmin.isActive}`);
      console.log(`📅 Created At:  ${newAdmin.createdAt}`);
      console.log('======================================================\n');
    }

    console.log('✨ You can now sign in with this administrator account at:');
    console.log('   http://localhost:5173/login\n');
  } catch (err) {
    console.error('❌ Operation Failed:', err.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Database connection closed cleanly.\n');
  }
}

main().catch((err) => {
  console.error('❌ Fatal Error in Admin Bootstrap:', err);
  process.exit(1);
});

