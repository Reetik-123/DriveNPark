import dotenv from 'dotenv';
// Load environment variables before any other imports
dotenv.config();

import http from 'http';
import app from './app.js';
import { connectDB } from './config/db.js';
import { initSocket, closeSocket } from './services/socket.service.js';
import { autoCompleteExpiredBookings } from './services/booking.service.js';

const PORT = process.env.PORT || 5001;

// Initialize connection to MongoDB Atlas
connectDB().then(() => {
  // Run initial sweep for expired confirmed bookings
  autoCompleteExpiredBookings().catch((err) =>
    console.error('⚠️ [Auto-Complete Sweep] Initial check failed:', err.message)
  );
});

// Periodic background sweep for overdue confirmed bookings (every 60 seconds)
const autoCompleteInterval = setInterval(() => {
  autoCompleteExpiredBookings().catch((err) =>
    console.error('⚠️ [Auto-Complete Sweep] Interval check failed:', err.message)
  );
}, 60000);

// Create HTTP Server & initialize Socket.IO
const httpServer = http.createServer(app);
initSocket(httpServer);

// Start HTTP server
const server = httpServer.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`🚀 [DriveNPark Server] Running at: http://localhost:${PORT}`);
  console.log(`📡 [Health Endpoint] http://localhost:${PORT}/api/health`);
  console.log(`⚡ [Socket.IO]       Initialized on port ${PORT}`);
  console.log(`⚙️  [Environment]     ${process.env.NODE_ENV || 'development'}`);
  console.log(`======================================================\n`);
});

// Handle unhandled Promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ [Unhandled Rejection at Promise]:', promise, 'reason:', reason);
});

// Handle uncaught synchronous exceptions
process.on('uncaughtException', (error) => {
  console.error('❌ [Uncaught Exception]:', error);
  process.exit(1);
});

// Graceful shutdown handling
const shutdown = async () => {
  console.log('\n🛑 [DriveNPark Server] Gracefully shutting down...');
  clearInterval(autoCompleteInterval);
  await closeSocket();
  server.close(() => {
    console.log('🏁 [DriveNPark Server] HTTP server and Socket.IO closed.');
    process.exit(0);
  });
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

