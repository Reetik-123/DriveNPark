import mongoose from 'mongoose';

/**
 * MongoDB Atlas Connection Module using Mongoose
 *
 * Connects to MongoDB Atlas using the connection string configured in MONGODB_URI.
 * Ensures the target database is explicitly set to 'drivenpark'.
 * Includes graceful connection lifecycle handling, security (sanitizes credentials in logs),
 * and non-blocking error handling.
 */
export const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI;

  if (
    !mongoUri ||
    mongoUri.includes('<username>') ||
    mongoUri.includes('<password>') ||
    mongoUri.includes('<db_password>')
  ) {
    console.warn(
      '\n⚠️  [MongoDB Atlas] MONGODB_URI contains unreplaced placeholder credentials in server/.env.\n' +
      '   Please replace <db_password> with your actual MongoDB Atlas database user password.\n' +
      '   Server is running, but database status will remain disconnected until configured.\n'
    );
    return;
  }

  try {
    const conn = await mongoose.connect(mongoUri, {
      dbName: 'drivenpark',
      serverSelectionTimeoutMS: 5000,
    });

    console.log(
      `✅ [MongoDB Atlas] Connected successfully to host: ${conn.connection.host} | Database: ${conn.connection.name}`
    );
  } catch (error) {
    // Sanitize any accidental credentials in the error message before logging
    const safeErrorMessage = error.message.replace(/\/\/.*@/, '//****:****@');
    console.error(`❌ [MongoDB Atlas] Connection failed: ${safeErrorMessage}`);
    console.warn(
      '   Please verify your database password, network connection, and Atlas IP Access List (0.0.0.0/0).'
    );
  }
};

// Connection lifecycle event listeners
mongoose.connection.on('connected', () => {
  console.log(`ℹ️  [MongoDB Atlas] Connection established (DB: ${mongoose.connection.name})`);
});

mongoose.connection.on('disconnected', () => {
  console.log('ℹ️  [MongoDB Atlas] Disconnected');
});

mongoose.connection.on('error', (err) => {
  const safeMessage = err.message.replace(/\/\/.*@/, '//****:****@');
  console.error(`❌ [MongoDB Atlas] Runtime error: ${safeMessage}`);
});

export default connectDB;

