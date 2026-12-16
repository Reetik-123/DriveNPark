import crypto from 'crypto';
import jwt from 'jsonwebtoken';

/**
 * Generate short-lived JWT Access Token
 * @param {Object} user - User document or object with _id and role
 * @returns {string} Signed JWT Access Token
 */
export const generateAccessToken = (user) => {
  const payload = {
    id: user._id || user.id,
    role: user.role,
    tokenId: crypto.randomUUID(),
  };

  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  });
};

/**
 * Generate long-lived JWT Refresh Token
 * Includes unique tokenId (jti) to ensure cryptographic uniqueness upon rotation
 * @param {Object} user - User document or object with _id
 * @returns {string} Signed JWT Refresh Token
 */
export const generateRefreshToken = (user) => {
  const payload = {
    id: user._id || user.id,
    tokenId: crypto.randomUUID(),
  };

  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  });
};

/**
 * Verify JWT Access Token
 * @param {string} token
 * @returns {Object} Decoded payload
 */
export const verifyAccessToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET);
};

/**
 * Verify JWT Refresh Token
 * @param {string} token
 * @returns {Object} Decoded payload
 */
export const verifyRefreshToken = (token) => {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
};

/**
 * Securely hash tokens before storing in database using SHA-256
 * @param {string} token
 * @returns {string} Hex encoded hash
 */
export const hashToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

/**
 * Calculate Refresh Token Expiration Date (default 7 days)
 * @returns {Date}
 */
export const getRefreshTokenExpiryDate = () => {
  const expirationDays = 7;
  return new Date(Date.now() + expirationDays * 24 * 60 * 60 * 1000);
};

/**
 * Standard cookie configuration for refresh tokens
 * @returns {Object} Cookie options
 */
export const getRefreshTokenCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
  path: '/',
});

/**
 * Cookie options for clearing cookies (omits maxAge to avoid express deprecation warnings)
 * @returns {Object}
 */
export const getClearCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
  path: '/',
});
