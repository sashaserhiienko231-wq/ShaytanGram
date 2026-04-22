import { Router } from 'express';
import { authController } from '@/controllers/authController';
import { validateRequest } from '@/middleware/validation';
import { loginSchema, registerSchema, refreshTokenSchema } from '@/schemas/auth';

const router = Router();

// Register new user
router.post('/register', validateRequest(registerSchema), authController.register);

// Login user
router.post('/login', validateRequest(loginSchema), authController.login);

// Refresh access token
router.post('/refresh', validateRequest(refreshTokenSchema), authController.refreshToken);

// Logout user
router.post('/logout', authController.logout);

// Verify email
router.post('/verify-email', authController.verifyEmail);

// Request password reset
router.post('/forgot-password', authController.forgotPassword);

// Reset password
router.post('/reset-password', authController.resetPassword);

export default router;
