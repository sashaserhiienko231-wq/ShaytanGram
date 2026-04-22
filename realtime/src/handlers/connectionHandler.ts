import { Server } from 'socket.io';
import { AuthenticatedSocket } from '@/middleware/auth';
import { getRedisClient } from '@/config/redis';
import { logger } from '@/utils/logger';

export const handleConnection = (socket: AuthenticatedSocket, io: Server) => {
  const userId = socket.userId;

  // Join user to their personal room for direct messages
  socket.join(`user:${userId}`);

  // Store socket mapping in Redis
  const redis = getRedisClient();
  redis.setEx(`socket:${userId}`, 86400, socket.id); // 24 hours TTL

  // Handle joining chat rooms
  socket.on('join_chat', async (chatId: string) => {
    try {
      // TODO: Verify user is participant in chat
      socket.join(`chat:${chatId}`);
      
      // Store chat membership
      await redis.sAdd(`user_chats:${userId}`, chatId);
      await redis.sAdd(`chat_users:${chatId}`, userId);
      
      logger.info(`User ${userId} joined chat ${chatId}`);
      
      // Notify other participants
      socket.to(`chat:${chatId}`).emit('user_joined_chat', {
        userId,
        chatId,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error(`Error joining chat ${chatId}:`, error);
      socket.emit('error', { message: 'Failed to join chat' });
    }
  });

  // Handle leaving chat rooms
  socket.on('leave_chat', async (chatId: string) => {
    try {
      socket.leave(`chat:${chatId}`);
      
      // Remove chat membership
      await redis.sRem(`user_chats:${userId}`, chatId);
      await redis.sRem(`chat_users:${chatId}`, userId);
      
      logger.info(`User ${userId} left chat ${chatId}`);
      
      // Notify other participants
      socket.to(`chat:${chatId}`).emit('user_left_chat', {
        userId,
        chatId,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error(`Error leaving chat ${chatId}:`, error);
      socket.emit('error', { message: 'Failed to leave chat' });
    }
  });

  // Handle typing indicators
  socket.on('typing_start', (chatId: string) => {
    socket.to(`chat:${chatId}`).emit('user_typing', {
      userId,
      chatId,
      isTyping: true
    });
  });

  socket.on('typing_stop', (chatId: string) => {
    socket.to(`chat:${chatId}`).emit('user_typing', {
      userId,
      chatId,
      isTyping: false
    });
  });

  // Handle online status
  socket.on('user:online', async () => {
    try {
      await redis.setEx(`user_status:${userId}`, 300, 'online'); // 5 minutes TTL
      
      // Broadcast to all user's chats
      const userChats = await redis.sMembers(`user_chats:${userId}`);
      userChats.forEach(chatId => {
        socket.to(`chat:${chatId}`).emit('user_status_changed', {
          userId,
          status: 'online',
          timestamp: new Date().toISOString()
        });
      });
    } catch (error) {
      logger.error('Error setting user online status:', error);
    }
  });

  // Handle getting online users
  socket.on('get_online_users', async (chatId: string) => {
    try {
      const chatUsers = await redis.sMembers(`chat_users:${chatId}`);
      const onlineUsers: string[] = [];
      
      for (const userId of chatUsers) {
        const status = await redis.get(`user_status:${userId}`);
        if (status === 'online') {
          onlineUsers.push(userId);
        }
      }
      
      socket.emit('online_users', { chatId, users: onlineUsers });
    } catch (error) {
      logger.error('Error getting online users:', error);
      socket.emit('error', { message: 'Failed to get online users' });
    }
  });
};
