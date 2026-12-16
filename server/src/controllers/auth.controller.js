import crypto from 'crypto';
import User from '../models/User.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  hashToken,
  getRefreshTokenExpiryDate,
  getRefreshTokenCookieOptions,
  getClearCookieOptions,
} from '../utils/token.util.js';
import {
  validateRegisterInput,
  validateLoginInput,
} from '../validators/auth.validator.js';

/**
 * @desc    Register a new user (FINDER or PROVIDER)
 * @route   POST /api/auth/register
 * @access  Public
 */
export const register = async (req, res, next) => {
  try {
    const { isValid, errors } = validateRegisterInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const { name, email, password, role } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    // Check for existing user
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Email address is already registered. Please log in.',
      });
    }

    // Role assignment (Public registration only permits FINDER or PROVIDER)
    const assignedRole =
      role && role.trim().toUpperCase() === 'PROVIDER' ? 'PROVIDER' : 'FINDER';

    const user = new User({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: assignedRole,
      isActive: true,
      refreshTokens: [],
    });

    // Generate token pair
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // Hash refresh token before persisting to database
    const tokenHash = hashToken(refreshToken);
    const expiresAt = getRefreshTokenExpiryDate();

    user.refreshTokens.push({ tokenHash, expiresAt });
    await user.save();

    // Set secure HTTP-only cookie
    res.cookie('refreshToken', refreshToken, getRefreshTokenCookieOptions());

    return res.status(201).json({
      success: true,
      message: 'Registration successful.',
      accessToken,
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Authenticate user and return access token + refresh cookie
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = async (req, res, next) => {
  try {
    const { isValid, errors } = validateLoginInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    // Find user with password and refreshTokens fields included
    const user = await User.findOne({ email: normalizedEmail }).select(
      '+password +refreshTokens'
    );

    // Uniform authentication failure to prevent user enumeration
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Check account active status
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account is deactivated. Please contact support.',
      });
    }

    // Generate token pair
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    const tokenHash = hashToken(refreshToken);
    const expiresAt = getRefreshTokenExpiryDate();

    // Prune expired refresh tokens & add new hashed token
    const now = new Date();
    user.refreshTokens = user.refreshTokens.filter(
      (tokenRecord) => tokenRecord.expiresAt > now
    );
    user.refreshTokens.push({ tokenHash, expiresAt });
    await user.save();

    // Send HTTP-only cookie
    res.cookie('refreshToken', refreshToken, getRefreshTokenCookieOptions());

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      accessToken,
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Rotate and refresh access token using valid refresh token
 * @route   POST /api/auth/refresh
 * @access  Public (requires valid refresh token cookie or body)
 */
export const refresh = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token is required.',
      });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch (err) {
      res.clearCookie('refreshToken', getClearCookieOptions());
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired refresh token. Please log in again.',
      });
    }

    const user = await User.findById(decoded.id).select('+refreshTokens');

    if (!user) {
      res.clearCookie('refreshToken', getClearCookieOptions());
      return res.status(401).json({
        success: false,
        message: 'User belonging to this token no longer exists.',
      });
    }

    if (!user.isActive) {
      res.clearCookie('refreshToken', getClearCookieOptions());
      return res.status(403).json({
        success: false,
        message: 'Account is deactivated. Access denied.',
      });
    }

    const incomingHash = hashToken(refreshToken);
    const tokenIndex = user.refreshTokens.findIndex(
      (item) => item.tokenHash === incomingHash
    );

    // TOKEN REUSE / REVOKED TOKEN DETECTION: If token was signed by us but not found in user's active tokens
    if (tokenIndex === -1) {
      // Possible token theft or replay: invalidate all active sessions for this user
      user.refreshTokens = [];
      await user.save();
      res.clearCookie('refreshToken', getClearCookieOptions());
      return res.status(401).json({
        success: false,
        message: 'Invalid or revoked refresh token. All sessions revoked for security.',
      });
    }

    // Check expiration on record
    if (user.refreshTokens[tokenIndex].expiresAt < new Date()) {
      user.refreshTokens.splice(tokenIndex, 1);
      await user.save();
      res.clearCookie('refreshToken', getClearCookieOptions());
      return res.status(401).json({
        success: false,
        message: 'Refresh token has expired. Please log in again.',
      });
    }

    // Token Rotation: Remove the consumed refresh token
    user.refreshTokens.splice(tokenIndex, 1);

    // Generate new token pair
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);

    const newHash = hashToken(newRefreshToken);
    const expiresAt = getRefreshTokenExpiryDate();

    // Clean up expired tokens and add new one
    const now = new Date();
    user.refreshTokens = user.refreshTokens.filter(
      (record) => record.expiresAt > now
    );
    user.refreshTokens.push({ tokenHash: newHash, expiresAt });
    await user.save();

    // Send new cookie
    res.cookie('refreshToken', newRefreshToken, getRefreshTokenCookieOptions());

    return res.status(200).json({
      success: true,
      message: 'Token refreshed and rotated successfully.',
      accessToken: newAccessToken,
      refreshToken: newRefreshToken, // Available for mobile/Postman testing
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Revoke current refresh token and clear cookie
 * @route   POST /api/auth/logout
 * @access  Public
 */
export const logout = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken;

    if (refreshToken) {
      const incomingHash = hashToken(refreshToken);

      try {
        const decoded = verifyRefreshToken(refreshToken);
        if (decoded?.id) {
          await User.findByIdAndUpdate(decoded.id, {
            $pull: { refreshTokens: { tokenHash: incomingHash } },
          });
        }
      } catch (err) {
        // If JWT is expired or malformed, also attempt to clear by hash
        await User.updateMany(
          { 'refreshTokens.tokenHash': incomingHash },
          { $pull: { refreshTokens: { tokenHash: incomingHash } } }
        );
      }
    }

    // Clear HTTP-only cookie
    res.clearCookie('refreshToken', getClearCookieOptions());

    return res.status(200).json({
      success: true,
      message: 'Logged out successfully. Session revoked.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current authenticated user profile
 * @route   GET /api/auth/me
 * @access  Private (Requires valid Bearer access token)
 */
export const getMe = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      user: req.user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Request a password reset link/token for forgotten password
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email || typeof email !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    let resetToken = null;

    if (user && user.isActive) {
      // Generate unhashed reset token
      resetToken = crypto.randomBytes(32).toString('hex');
      // Hash token for database storage
      user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
      user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour validity
      await user.save();
    }

    // Always return success to prevent email enumeration attacks
    return res.status(200).json({
      success: true,
      message: 'If an account exists with this email, password reset instructions have been sent.',
      ...(process.env.NODE_ENV !== 'production' && resetToken ? { resetToken } : {}),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reset user password using token
 * @route   POST /api/auth/reset-password
 * @access  Public
 */
export const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;

    if (!token || typeof token !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Reset token is required.',
      });
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const hashedToken = crypto.createHash('sha256').update(token.trim()).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+password +refreshTokens');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Password reset token is invalid or has expired.',
      });
    }

    // Update password (pre-save hook hashes with bcrypt)
    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    // Invalidate existing sessions for security
    user.refreshTokens = [];
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Password has been reset successfully. You can now log in with your new password.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Change password for authenticated user
 * @route   PATCH /api/auth/change-password
 * @access  Private (Authenticated users only)
 */
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are both required.',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.',
      });
    }

    const user = await User.findById(req.user._id).select('+password +refreshTokens');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.',
      });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password does not match.',
      });
    }

    user.password = newPassword;
    // Invalidate refresh tokens of other sessions
    user.refreshTokens = [];
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update authenticated user profile information
 * @route   PATCH /api/auth/profile
 * @access  Private
 */
export const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, bio } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    if (name && typeof name === 'string') user.name = name.trim();
    if (phone !== undefined) user.phone = String(phone).trim();
    if (bio !== undefined) user.bio = String(bio).trim();

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

export default {
  register,
  login,
  refresh,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
  changePassword,
  updateProfile,
};
