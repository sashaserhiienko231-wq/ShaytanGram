import { Response } from 'express';
import { db } from '@/config/database';
import { createError, asyncHandler } from '@/middleware/errorHandler';
import { AuthRequest } from '@/middleware/auth';
import { UpdateUserData } from '@/models/User';
import { logger } from '@/utils/logger';

class UserController {
  getProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = req.user!;

    // Get user statistics
    const [chatCount, messageCount] = await Promise.all([
      db('chat_participants')
        .where({ user_id: user.id })
        .count('* as count')
        .first(),
      db('messages')
        .where({ sender_id: user.id })
        .count('* as count')
        .first()
    ]);

    res.json({
      user,
      stats: {
        chats: parseInt(chatCount?.count || '0'),
        messages: parseInt(messageCount?.count || '0')
      }
    });
  });

  updateProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.id;
    const updates: UpdateUserData = req.body;

    // Check if username is being updated and if it's already taken
    if (updates.display_name) {
      const existingUser = await db('users')
        .where('display_name', updates.display_name)
        .whereNot('id', userId)
        .first();

      if (existingUser) {
        throw createError('Display name is already taken', 409);
      }
    }

    // Update user
    const [updatedUser] = await db('users')
      .where({ id: userId })
      .update({
        ...updates,
        updated_at: new Date()
      })
      .returning('*');

    // Remove sensitive data
    const { password_hash: _, ...userWithoutPassword } = updatedUser;

    logger.info(`User profile updated: ${userId}`);

    res.json({
      message: 'Profile updated successfully',
      user: userWithoutPassword
    });
  });

  searchUsers = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { query, limit = 20, offset = 0 } = req.query as any;

    const users = await db('users')
      .where('is_active', true)
      .where(function() {
        this.where('username', 'ilike', `%${query}%`)
            .orWhere('display_name', 'ilike', `%${query}%`);
      })
      .whereNot('id', req.user!.id) // Exclude current user
      .select([
        'id',
        'username',
        'display_name',
        'avatar_url',
        'bio',
        'is_verified',
        'online_status',
        'last_seen'
      ])
      .orderBy('username')
      .limit(parseInt(limit))
      .offset(parseInt(offset));

    res.json({
      users,
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        total: users.length
      }
    });
  });

  getUserById = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;

    const user = await db('users')
      .where({ id, is_active: true })
      .select([
        'id',
        'username',
        'display_name',
        'avatar_url',
        'bio',
        'is_verified',
        'online_status',
        'last_seen',
        'created_at'
      ])
      .first();

    if (!user) {
      throw createError('User not found', 404);
    }

    res.json({ user });
  });

  updateStatus = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { online_status } = req.body;
    const userId = req.user!.id;

    const [updatedUser] = await db('users')
      .where({ id: userId })
      .update({
        online_status,
        last_seen: online_status === 'online' ? new Date() : new Date(),
        updated_at: new Date()
      })
      .returning([
        'id',
        'username',
        'display_name',
        'online_status',
        'last_seen'
      ]);

    logger.info(`User status updated: ${userId} -> ${online_status}`);

    res.json({
      message: 'Status updated successfully',
      user: updatedUser
    });
  });

  getUserChats = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.id;
    const { limit = 20, offset = 0 } = req.query as any;

    const chats = await db('chats')
      .join('chat_participants', 'chats.id', 'chat_participants.chat_id')
      .where('chat_participants.user_id', userId)
      .select([
        'chats.id',
        'chats.name',
        'chats.type',
        'chats.avatar_url',
        'chats.last_message_at',
        'chats.is_private',
        'chat_participants.role',
        'chat_participants.last_read_at',
        'chat_participants.is_muted'
      ])
      .orderBy('chats.last_message_at', 'desc')
      .limit(parseInt(limit))
      .offset(parseInt(offset));

    // Get unread message counts for each chat
    const chatIds = chats.map(chat => chat.id);
    const unreadCounts = await db('messages')
      .join('chat_participants', 'messages.chat_id', 'chat_participants.chat_id')
      .whereIn('messages.chat_id', chatIds)
      .where('chat_participants.user_id', userId)
      .whereRaw('messages.created_at > chat_participants.last_read_at OR chat_participants.last_read_at IS NULL')
      .select('messages.chat_id')
      .count('* as unread_count')
      .groupBy('messages.chat_id');

    // Attach unread counts to chats
    const chatsWithUnread = chats.map(chat => {
      const unread = unreadCounts.find(count => count.chat_id === chat.id);
      return {
        ...chat,
        unread_count: parseInt(unread?.unread_count || '0')
      };
    });

    res.json({
      chats: chatsWithUnread,
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        total: chatsWithUnread.length
      }
    });
  });

  blockUser = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id: userIdToBlock } = req.params;
    const currentUserId = req.user!.id;

    if (userIdToBlock === currentUserId) {
      throw createError('You cannot block yourself', 400);
    }

    // Check if user exists
    const userToBlock = await db('users')
      .where({ id: userIdToBlock, is_active: true })
      .first();

    if (!userToBlock) {
      throw createError('User not found', 404);
    }

    // Add to blocked users table (create if not exists)
    try {
      await db.schema.createTableIfNotExists('blocked_users', function(table) {
        table.uuid('id').primary().defaultTo(db.raw('gen_random_uuid()'));
        table.uuid('blocker_id').references('id').inTable('users').onDelete('CASCADE');
        table.uuid('blocked_id').references('id').inTable('users').onDelete('CASCADE');
        table.timestamp('created_at').defaultTo(db.fn.now());
        table.unique(['blocker_id', 'blocked_id']);
      });
    } catch (error) {
      // Table might already exist
    }

    await db('blocked_users').insert({
      blocker_id: currentUserId,
      blocked_id: userIdToBlock
    });

    logger.info(`User ${currentUserId} blocked user ${userIdToBlock}`);

    res.json({ message: 'User blocked successfully' });
  });

  unblockUser = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id: userIdToUnblock } = req.params;
    const currentUserId = req.user!.id;

    await db('blocked_users')
      .where({
        blocker_id: currentUserId,
        blocked_id: userIdToUnblock
      })
      .del();

    logger.info(`User ${currentUserId} unblocked user ${userIdToUnblock}`);

    res.json({ message: 'User unblocked successfully' });
  });
}

export const userController = new UserController();
