import { Server } from 'socket.io';
import { AuthenticatedSocket } from '@/middleware/auth';
import { getRedisClient } from '@/config/redis';
import { logger } from '@/utils/logger';

export const handleChatEvents = (socket: AuthenticatedSocket, io: Server) => {
  const userId = socket.userId;

  // Handle creating a new chat
  socket.on('create_chat', async (data: {
    type: 'direct' | 'group' | 'channel';
    name?: string;
    participantIds: string[];
  }) => {
    try {
      const { type, name, participantIds } = data;
      
      // TODO: Validate chat creation permissions
      // TODO: Create chat in database
      
      const chat = {
        id: `chat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type,
        name,
        createdBy: userId,
        participantIds: [userId, ...participantIds],
        createdAt: new Date().toISOString()
      };

      // Add all participants to chat room
      const allParticipants = [userId, ...participantIds];
      allParticipants.forEach(participantId => {
        // Get user's socket and add to chat room
        getRedisClient().get(`socket:${participantId}`).then(socketId => {
          if (socketId) {
            io.sockets.sockets.get(socketId)?.join(`chat:${chat.id}`);
          }
        });
      });

      // Notify all participants
      allParticipants.forEach(participantId => {
        io.to(`user:${participantId}`).emit('chat_created', chat);
      });
      
      logger.info(`Chat ${chat.id} created by user ${userId}`);
    } catch (error) {
      logger.error('Error creating chat:', error);
      socket.emit('error', { message: 'Failed to create chat' });
    }
  });

  // Handle updating chat
  socket.on('update_chat', async (data: {
    chatId: string;
    name?: string;
    description?: string;
  }) => {
    try {
      const { chatId, name, description } = data;
      
      // TODO: Validate update permissions (admin only)
      // TODO: Update chat in database
      
      const updatedChat = {
        id: chatId,
        name,
        description,
        updatedAt: new Date().toISOString()
      };

      // Broadcast to all chat participants
      io.to(`chat:${chatId}`).emit('chat_updated', updatedChat);
      
      logger.info(`Chat ${chatId} updated by user ${userId}`);
    } catch (error) {
      logger.error('Error updating chat:', error);
      socket.emit('error', { message: 'Failed to update chat' });
    }
  });

  // Handle adding participants to chat
  socket.on('add_participants', async (data: {
    chatId: string;
    participantIds: string[];
  }) => {
    try {
      const { chatId, participantIds } = data;
      
      // TODO: Validate permissions (admin/moderator only)
      // TODO: Add participants in database
      
      // Add new participants to chat room
      participantIds.forEach(participantId => {
        getRedisClient().get(`socket:${participantId}`).then(socketId => {
          if (socketId) {
            const userSocket = io.sockets.sockets.get(socketId);
            userSocket?.join(`chat:${chatId}`);
            userSocket?.emit('added_to_chat', { chatId });
          }
        });
      });

      // Notify existing participants
      io.to(`chat:${chatId}`).emit('participants_added', {
        chatId,
        participantIds,
        addedBy: userId
      });
      
      logger.info(`Participants added to chat ${chatId} by user ${userId}`);
    } catch (error) {
      logger.error('Error adding participants:', error);
      socket.emit('error', { message: 'Failed to add participants' });
    }
  });

  // Handle removing participants from chat
  socket.on('remove_participant', async (data: {
    chatId: string;
    participantId: string;
  }) => {
    try {
      const { chatId, participantId } = data;
      
      // TODO: Validate permissions
      // TODO: Remove participant from database
      
      // Remove participant from chat room
      getRedisClient().get(`socket:${participantId}`).then(socketId => {
        if (socketId) {
          const userSocket = io.sockets.sockets.get(socketId);
          userSocket?.leave(`chat:${chatId}`);
          userSocket?.emit('removed_from_chat', { chatId });
        }
      });

      // Notify remaining participants
      socket.to(`chat:${chatId}`).emit('participant_removed', {
        chatId,
        participantId,
        removedBy: userId
      });
      
      logger.info(`Participant ${participantId} removed from chat ${chatId} by user ${userId}`);
    } catch (error) {
      logger.error('Error removing participant:', error);
      socket.emit('error', { message: 'Failed to remove participant' });
    }
  });

  // Handle leaving chat
  socket.on('leave_chat', async (chatId: string) => {
    try {
      // TODO: Remove user from chat in database
      
      socket.leave(`chat:${chatId}`);
      
      // Remove from Redis sets
      const redis = getRedisClient();
      await redis.sRem(`user_chats:${userId}`, chatId);
      await redis.sRem(`chat_users:${chatId}`, userId);
      
      // Notify other participants
      socket.to(`chat:${chatId}`).emit('participant_left', {
        chatId,
        userId,
        timestamp: new Date().toISOString()
      });
      
      logger.info(`User ${userId} left chat ${chatId}`);
    } catch (error) {
      logger.error('Error leaving chat:', error);
      socket.emit('error', { message: 'Failed to leave chat' });
    }
  });

  // Handle deleting chat
  socket.on('delete_chat', async (chatId: string) => {
    try {
      // TODO: Validate permissions (creator only)
      // TODO: Delete chat from database
      
      // Notify all participants and remove from chat room
      io.to(`chat:${chatId}`).emit('chat_deleted', {
        chatId,
        deletedBy: userId
      });
      
      // Remove all participants from room
      const chatUsers = await getRedisClient().sMembers(`chat_users:${chatId}`);
      chatUsers.forEach(participantId => {
        getRedisClient().get(`socket:${participantId}`).then(socketId => {
          if (socketId) {
            io.sockets.sockets.get(socketId)?.leave(`chat:${chatId}`);
          }
        });
      });
      
      // Clean up Redis
      const redis = getRedisClient();
      await redis.del(`chat_users:${chatId}`);
      
      logger.info(`Chat ${chatId} deleted by user ${userId}`);
    } catch (error) {
      logger.error('Error deleting chat:', error);
      socket.emit('error', { message: 'Failed to delete chat' });
    }
  });

  // Handle chat typing status
  socket.on('chat_typing', (data: {
    chatId: string;
    isTyping: boolean;
  }) => {
    const { chatId, isTyping } = data;
    
    socket.to(`chat:${chatId}`).emit('user_chat_typing', {
      userId,
      chatId,
      isTyping,
      timestamp: new Date().toISOString()
    });
  });
};
