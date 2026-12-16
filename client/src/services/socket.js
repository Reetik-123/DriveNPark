import { io } from 'socket.io-client';

let socket = null;
let currentToken = null;

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  (import.meta.env.VITE_API_BASE_URL
    ? import.meta.env.VITE_API_BASE_URL.replace(/\/api\/?$/, '')
    : 'http://localhost:5001');

/**
 * Connect to Socket.IO server with JWT authentication
 * @param {string} token - JWT access token
 * @returns {import('socket.io-client').Socket}
 */
export const connectSocket = (token) => {
  if (!token) {
    disconnectSocket();
    return null;
  }

  // If already connected with the same token, reuse existing socket
  if (socket && socket.connected && currentToken === token) {
    return socket;
  }

  // If connected with a different token, disconnect first
  if (socket) {
    socket.disconnect();
  }

  currentToken = token;

  socket = io(SOCKET_URL, {
    auth: {
      token,
    },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 20000,
  });

  return socket;
};

/**
 * Get active socket instance
 * @returns {import('socket.io-client').Socket|null}
 */
export const getSocket = () => {
  return socket;
};

/**
 * Safely disconnect socket
 */
export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
    currentToken = null;
  }
};

export default {
  connectSocket,
  getSocket,
  disconnectSocket,
};

