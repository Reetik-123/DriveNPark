import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

let io = null;

const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:3000',
];

/**
 * Initialize Socket.IO with HTTP server instance
 * @param {import('http').Server} httpServer
 * @param {Object} customOptions
 * @returns {Server}
 */
export const initSocket = (httpServer, customOptions = {}) => {
  const allowedOrigins = [
    ...(process.env.CLIENT_URL ? [process.env.CLIENT_URL] : []),
    ...DEFAULT_ALLOWED_ORIGINS,
  ];

  io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin) || allowedOrigins.some((o) => origin.startsWith(o))) {
          callback(null, true);
        } else {
          callback(new Error(`Origin ${origin} not allowed by Socket.IO CORS policy`));
        }
      },
      credentials: true,
      methods: ['GET', 'POST'],
    },
    pingTimeout: 30000,
    pingInterval: 25000,
    ...customOptions,
  });

  // ==============================================================
  // Connection Authentication Middleware
  // ==============================================================
  io.use(async (socket, next) => {
    try {
      // 1. Extract token from auth payload or authorization header
      let token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization ||
        socket.handshake.query?.token;

      if (!token) {
        return next(new Error('Authentication error: Missing access token.'));
      }

      // Strip 'Bearer ' prefix if passed
      if (typeof token === 'string' && token.startsWith('Bearer ')) {
        token = token.slice(7).trim();
      }

      // 2. Verify JWT signature and expiration
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (!decoded || !decoded.id) {
        return next(new Error('Authentication error: Invalid token payload.'));
      }

      // 3. Verify user in database
      const user = await User.findById(decoded.id).select('-password');
      if (!user) {
        return next(new Error('Authentication error: User not found.'));
      }

      if (user.isActive === false) {
        return next(new Error('Authentication error: User account is deactivated.'));
      }

      // 4. Attach sanitized authenticated user to socket instance
      socket.user = {
        _id: user._id.toString(),
        role: user.role,
        name: user.name,
        email: user.email,
      };

      return next();
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return next(new Error('Authentication error: Access token has expired.'));
      }
      return next(new Error(`Authentication error: ${err.message || 'Invalid token.'}`));
    }
  });

  // ==============================================================
  // Connection Event Handlers
  // ==============================================================
  io.on('connection', (socket) => {
    const userId = socket.user._id;
    const userRoom = `user:${userId}`;

    // Automatically join the user's private notification room
    socket.join(userRoom);

    // Enforce room security: Reject requests to join foreign user rooms
    socket.on('join_room', (roomName, callback) => {
      if (typeof roomName !== 'string' || roomName !== userRoom) {
        if (typeof callback === 'function') {
          callback({
            success: false,
            message: 'Access denied: You can only join your own authenticated notification room.',
          });
        }
        socket.emit('error', {
          message: 'Access denied: You can only join your own authenticated notification room.',
        });
        return;
      }

      socket.join(roomName);
      if (typeof callback === 'function') {
        callback({ success: true, room: roomName });
      }
    });

    socket.on('disconnect', (reason) => {
      // Disconnect cleanup handled automatically by Socket.IO room management
    });
  });

  return io;
};

/**
 * Retrieve initialized Socket.IO instance
 * @returns {Server|null}
 */
export const getIO = () => {
  return io;
};

/**
 * Emit realtime event to a specific authenticated user's private room
 * @param {string} userId - User ObjectId string
 * @param {string} event - Event name
 * @param {any} payload - Event payload
 * @returns {boolean} Whether emission was dispatched
 */
export const emitToUser = (userId, event, payload) => {
  if (!io) {
    return false;
  }
  try {
    const userRoom = `user:${userId.toString()}`;
    io.to(userRoom).emit(event, payload);
    return true;
  } catch (err) {
    console.error(`❌ [Socket.IO] Error emitting '${event}' to user ${userId}:`, err.message);
    return false;
  }
};

/**
 * Check whether a user has any active connected sockets
 * @param {string} userId
 * @returns {boolean}
 */
export const isUserOnline = (userId) => {
  if (!io) return false;
  const userRoom = `user:${userId.toString()}`;
  const room = io.sockets.adapter?.rooms?.get(userRoom);
  return Boolean(room && room.size > 0);
};

/**
 * Close socket server instance
 */
export const closeSocket = async () => {
  if (io) {
    await new Promise((resolve) => io.close(resolve));
    io = null;
  }
};

export default {
  initSocket,
  getIO,
  emitToUser,
  isUserOnline,
  closeSocket,
};

