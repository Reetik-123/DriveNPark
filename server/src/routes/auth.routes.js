import { Router } from 'express';
import {
  register,
  login,
  refresh,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
  changePassword,
  updateProfile,
} from '../controllers/auth.controller.js';
import { authenticate, authorizeRoles } from '../middleware/auth.middleware.js';

const router = Router();

// ==============================================================
// Public Authentication Routes
// ==============================================================
router.post('/register', register);
router.post('/login', login);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

// ==============================================================
// Protected User Routes
// ==============================================================
router.get('/me', authenticate, getMe);
router.patch('/profile', authenticate, updateProfile);
router.patch('/change-password', authenticate, changePassword);

// ==============================================================
// Role-Based Authorization Verification Routes
// ==============================================================
router.get('/test-role/admin', authenticate, authorizeRoles('ADMIN'), (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome Admin: Role verified successfully.',
    user: req.user.toJSON(),
  });
});

router.get(
  '/test-role/provider',
  authenticate,
  authorizeRoles('ADMIN', 'PROVIDER'),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: 'Welcome Provider/Admin: Role verified successfully.',
      user: req.user.toJSON(),
    });
  }
);

export default router;

