import mongoose from 'mongoose';

/**
 * Health-check Controller
 *
 * Exposes the operational status of the server and the Mongoose MongoDB connection.
 * Returns HTTP 200 with JSON payload detailing uptime, environment, and DB status.
 */
export const getHealthStatus = (req, res) => {
  const dbStateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const dbState = mongoose.connection.readyState;
  const isDbConnected = dbState === 1;

  res.status(200).json({
    success: true,
    status: 'healthy',
    message: 'DriveNPark – Smart Parking Marketplace API is operational',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    environment: process.env.NODE_ENV || 'development',
    services: {
      server: {
        status: 'online',
        port: process.env.PORT || 5001,
      },
      database: {
        provider: 'MongoDB Atlas (Mongoose)',
        name: mongoose.connection.name || 'drivenpark',
        status: dbStateMap[dbState] || 'unknown',
        readyState: dbState,
        connected: isDbConnected,
      },
    },
    version: '1.0.0',
  });
};

