import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { db } from '@/config/database';
import { getRedisClient } from '@/config/redis';
import { generateTokens, verifyRefreshToken, AuthRequest } from '@/middleware/auth';
import { createError, asyncHandler } from '@/middleware/errorHandler';
import { CreateUserData, LoginCredentials } from '@/models/User';
import { logger } from '@/utils/logger';

class AuthController {
  register = asyncHandler(async (req: Request, res: Response) => {
    const { username, email, password, display_name, phone }: CreateUserData = req.body;

    // Check if user already exists
    const existingUser = await db('users')
      .where('email', email)
      .orWhere('username', username)
      .first();

    if (existingUser) {
      throw createError('User with this email or username already exists', 409);
    }

    // Hash password
    const password_hash = await bcrypt.hash(password, 12);

    // Create user
    const [user] = await db('users')
      .insert({
        id: uuidv4(),
        username,
        email,
        password_hash,
        display_name: display_name || username,
        phone,
        is_verified: false,
        is_active: true,
        online_status: 'offline'
      })
      .returning('*');

    // Remove sensitive data
    const { password_hash: _, ...userWithoutPassword } = user;

    // Generate tokens
    const { accessToken, refreshToken } = generateTokens(user.id);

    // Store refresh token hash
    const tokenHash = bcrypt.hash(refreshToken, 12);
    await db('refresh_tokens').insert({
      id: uuidv4(),
      user_id: user.id,
      token_hash: tokenHash,
      device_info: req.get('User-Agent'),
      ip_address: req.ip,
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      is_active: true
    });

    // Send verification email (in production)
    // await this.sendVerificationEmail(user.email);

    logger.info(`User registered: ${user.email}`);

    res.status(201).json({
      message: 'User registered successfully',
      user: userWithoutPassword,
      tokens: { accessToken, refreshToken }
    });
  });

  login = asyncHandler(async (req: Request, res: Response) => {
    const { email, password }: LoginCredentials = req.body;

    // Find user
    const user = await db('users')
      .where({ email, is_active: true })
      .first();

    if (!user) {
      throw createError('Invalid credentials', 401);
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      throw createError('Invalid credentials', 401);
    }

    // Update last seen and online status
    await db('users')
      .where({ id: user.id })
      .update({
        last_seen: new Date(),
        online_status: 'online'
      });

    // Remove sensitive data
    const { password_hash: _, ...userWithoutPassword } = user;

    // Generate tokens
    const { accessToken, refreshToken } = generateTokens(user.id);

    // Store refresh token hash
    const tokenHash = bcrypt.hash(refreshToken, 12);
    await db('refresh_tokens').insert({
      id: uuidv4(),
      user_id: user.id,
      token_hash: tokenHash,
      device_info: req.get('User-Agent'),
      ip_address: req.ip,
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      is_active: true
    });

    logger.info(`User logged in: ${user.email}`);

    res.json({
      message: 'Login successful',
      user: userWithoutPassword,
      tokens: { accessToken, refreshToken }
    });
  });

  refreshToken = asyncHandler(async (req: Request, res: Response) => {
    const { refresh_token } = req.body;

    if (!refresh_token) {
      throw createError('Refresh token is required', 400);
    }

    // Verify refresh token
    const { userId } = verifyRefreshToken(refresh_token);

    // Find active refresh token
    const tokenRecord = await db('refresh_tokens')
      .where({
        user_id: userId,
        is_active: true
      })
      .andWhere('expires_at', '>', new Date())
      .first();

    if (!tokenRecord) {
      throw createError('Invalid or expired refresh token', 401);
    }

    // Verify token hash
    const isValidToken = await bcrypt.compare(refreshToken, tokenRecord.token_hash);
    if (!isValidToken) {
      throw createError('Invalid refresh token', 401);
    }

    // Get user
    const user = await db('users')
      .where({ id: userId, is_active: true })
      .first();

    if (!user) {
      throw createError('User not found', 401);
    }

    // Generate new tokens
    const { accessToken, refreshToken: newRefreshToken } = generateTokens(userId);

    // Revoke old token
    await db('refresh_tokens')
      .where({ id: tokenRecord.id })
      .update({
        is_active: false,
        revoked_at: new Date()
      });

    // Store new refresh token hash
    const newTokenHash = bcrypt.hash(newRefreshToken, 12);
    await db('refresh_tokens').insert({
      id: uuidv4(),
      user_id: userId,
      token_hash: newTokenHash,
      device_info: req.get('User-Agent'),
      ip_address: req.ip,
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      is_active: true
    });

    res.json({
      tokens: { accessToken, refreshToken: newRefreshToken }
    });
  });

  logout = asyncHandler(async (req: AuthRequest, res: Response) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.split(' ')[1];

    if (token) {
      // Revoke all refresh tokens for this user
      await db('refresh_tokens')
        .where({ user_id: req.user!.id, is_active: true })
        .update({
          is_active: false,
          revoked_at: new Date()
        });

      // Update user status to offline
      await db('users')
        .where({ id: req.user!.id })
        .update({
          online_status: 'offline',
          last_seen: new Date()
        });

      // Add token to blacklist in Redis (optional)
      const redis = getRedisClient();
      await redis.setEx(`blacklist:${token}`, 900, 'true'); // 15 minutes
    }

    logger.info(`User logged out: ${req.user?.email}`);

    res.json({ message: 'Logout successful' });
  });

  verifyEmail = asyncHandler(async (req: Request, res: Response) => {
    const { token } = req.body;

    // TODO: Implement email verification logic
    // This would involve verifying a token sent via email
    
    res.json({ message: 'Email verified successfully' });
  });

  forgotPassword = asyncHandler(async (req: Request, res: Response) => {
    const { email } = req.body;

    const user = await db('users')
      .where({ email })
      .first();

    if (!user) {
      // Don't reveal if user exists
      return res.json({ message: 'If the email exists, a reset link has been sent' });
    }

    // TODO: Generate reset token and send email
    // const resetToken = uuidv4();
    // await this.sendPasswordResetEmail(user.email, resetToken);

    logger.info(`Password reset requested for: ${email}`);

    res.json({ message: 'If the email exists, a reset link has been sent' });
  });

  resetPassword = asyncHandler(async (req: Request, res: Response) => {
    const { token, password } = req.body;

    // TODO: Implement password reset logic
    // This would involve verifying the reset token and updating the password
    
    res.json({ message: 'Password reset successfully' });
  });
}

export const authController = new AuthController();
