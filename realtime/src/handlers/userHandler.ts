import { Server } from 'socket.io';
import { AuthenticatedSocket } from '@/middleware/auth';
import { getRedisClient } from '@/config/redis';
import { logger } from '@/utils/logger';

export const handleUserEvents = (socket: AuthenticatedSocket, io: Server) => {
  const userId = socket.userId;

  // Handle user status updates
  socket.on('user_status_update', async (data: {
    status: 'online' | 'offline' | 'away';
  }) => {
    try {
      const { status } = data;
      
      // Update status in Redis
      const redis = getRedisClient();
      if (status === 'online') {
        await redis.setEx(`user_status:${userId}`, 300, status); // 5 minutes TTL
      } else {
        await redis.setEx(`user_status:${userId}`, 86400, status); // 24 hours TTL
      }
      
      // Get user's chats and broadcast status change
      const userChats = await redis.sMembers(`user_chats:${userId}`);
      const statusUpdate = {
        userId,
        status,
        timestamp: new Date().toISOString()
      };
      
      userChats.forEach(chatId => {
        io.to(`chat:${chatId}`).emit('user_status_changed', statusUpdate);
      });
      
      logger.info(`User ${userId} status updated to ${status}`);
    } catch (error) {
      logger.error('Error updating user status:', error);
      socket.emit('error', { message: 'Failed to update status' });
    }
  });

  // Handle user profile updates
  socket.on('user_profile_update', async (data: {
    displayName?: string;
    avatarUrl?: string;
    bio?: string;
  }) => {
    try {
      const { displayName, avatarUrl, bio } = data;
      
      // TODO: Update user profile in database
      
      // Get user's chats and broadcast profile update
      const redis = getRedisClient();
      const userChats = await redis.sMembers(`user_chats:${userId}`);
      const profileUpdate = {
        userId,
        displayName,
        avatarUrl,
        bio,
        timestamp: new Date().toISOString()
      };
      
      userChats.forEach(chatId => {
        io.to(`chat:${chatId}`).emit('user_profile_updated', profileUpdate);
      });
      
      logger.info(`User ${userId} profile updated`);
    } catch (error) {
      logger.error('Error updating user profile:', error);
      socket.emit('error', { message: 'Failed to update profile' });
    }
  });

  // Handle user blocking/unblocking
  socket.on('block_user', async (data: {
    blockedUserId: string;
  }) => {
    try {
      const { blockedUserId } = data;
      
      // TODO: Add block relationship in database
      
      // Store block in Redis
      const redis = getRedisClient();
      await redis.sAdd(`blocked_users:${userId}`, blockedUserId);
      
      // Notify blocked user (if online)
      const socketId = await redis.get(`socket:${blockedUserId}`);
      if (socketId) {
        io.sockets.sockets.get(socketId)?.emit('user_blocked', {
          blockedBy: userId,
          timestamp: new Date().toISOString()
        });
      }
      
      logger.info(`User ${userId} blocked user ${blockedUserId}`);
    } catch (error) {
      logger.error('Error blocking user:', error);
      socket.emit('error', { message: 'Failed to block user' });
    }
  });

  socket.on('unblock_user', async (data: {
    blockedUserId: string;
  }) => {
    try {
      const { blockedUserId } = data;
      
      // TODO: Remove block relationship from database
      
      // Remove block from Redis
      const redis = getRedisClient();
      await redis.sRem(`blocked_users:${userId}`, blockedUserId);
      
      logger.info(`User ${userId} unblocked user ${blockedUserId}`);
    } catch (error) {
      logger.error('Error unblocking user:', error);
      socket.emit('error', { message: 'Failed to unblock user' });
    }
  });

  // Handle getting user presence
  socket.on('get_user_presence', async (data: {
    userIds: string[];
  }) => {
    try {
      const { userIds } = data;
      const redis = getRedisClient();
      
      const presencePromises = userIds.map(async (id: string) => {
        const status = await redis.get(`user_status:${id}`);
        const socketId = await redis.get(`socket:${id}`);
        const isOnline = status === 'online' && socketId !== null;
        
        return {
          userId: id,
          status: status || 'offline',
          isOnline,
          lastSeen: isOnline ? null : new Date().toISOString() // TODO: Get actual last seen from database
        };
      });
      
      const presence = await Promise.all(presencePromises);
      socket.emit('user_presence', presence);
    } catch (error) {
      logger.error('Error getting user presence:', error);
      socket.emit('error', { message: 'Failed to get user presence' });
    }
  });

  // Handle search for users
  socket.on('search_users', async (data: {
    query: string;
    limit?: number;
  }) => {
    try {
      const { query, limit = 20 } = data;
      
      // TODO: Implement user search in database
      // For now, return empty results
      
      socket.emit('user_search_results', {
        query,
        users: [],
        total: 0
      });
    } catch (error) {
      logger.error('Error searching users:', error);
      socket.emit('error', { message: 'Failed to search users' });
    }
  });

  // Handle getting user info
  socket.on('get_user_info', async (data: {
    userId: string;
  }) => {
    try {
      const { userId } = data;
      
      // TODO: Get user info from database
      // For now, return basic info
      
      const redis = getRedisClient();
      const status = await redis.get(`user_status:${userId}`);
      const isOnline = status === 'online';
      
      socket.emit('user_info', {
        userId,
        status: status || 'offline',
        isOnline,
        // TODO: Add actual user data
        displayName: `User ${userId}`,
        avatarUrl: null
      });
    } catch (error) {
      logger.error('Error getting user info:', error);
      socket.emit('error', { message: 'Failed to get user info' });
    }
  });
};
