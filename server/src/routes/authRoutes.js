import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { loginLimiter } from '../middleware/loginLimiter.js';
import {
  signup,
  login,
  getMe,
  usernameAvailable,
  forgotPassword,
  resetPassword,
} from '../controllers/authController.js';

// Mounted in app.js at /api/auth, so '/login' here is /api/auth/login.
const router = Router();

router.post('/signup', signup);
// loginLimiter runs first: it blocks a name after too many wrong passwords.
router.post('/login', loginLimiter, login);
router.get('/me', requireAuth, getMe);
router.get('/username-available', usernameAvailable);

// Forgot password: 1) ask for a link   2) use the link to set a new password
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

export default router;
