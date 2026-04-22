import { Server } from 'socket.io';
import { AuthenticatedSocket } from '@/middleware/auth';
import { getRedisClient } from '@/config/redis';
import { logger } from '@/utils/logger';

export const handleMessageEvents = (socket: AuthenticatedSocket, io: Server) => {
  const userId = socket.userId;

  // Handle new message
  socket.on('send_message', async (data: {
    chatId: string;
    content: string;
    type: 'text' | 'image' | 'file' | 'voice' | 'video';
    fileUrl?: string;
    fileName?: string;
    fileSize?: number;
    mimeType?: string;
    replyToId?: string;
  }) => {
    try {
      const { chatId, content, type, fileUrl, fileName, fileSize, mimeType, replyToId } = data;
      
      // TODO: Validate message data and permissions
      // TODO: Save message to database
      
      const message = {
        id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        chatId,
        senderId: userId,
        content,
        type,
        fileUrl,
        fileName,
        fileSize,
        mimeType,
        replyToId,
        timestamp: new Date().toISOString(),
        isEdited: false
      };

      // Broadcast to chat room
      io.to(`chat:${chatId}`).emit('new_message', message);
      
      // Store in Redis for offline users
      const redis = getRedisClient();
      await redis.lPush(`chat_messages:${chatId}`, JSON.stringify(message));
      await redis.lTrim(`chat_messages:${chatId}`, 0, 999); // Keep last 1000 messages
      
      logger.info(`Message sent in chat ${chatId} by user ${userId}`);
    } catch (error) {
      logger.error('Error sending message:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // Handle message editing
  socket.on('edit_message', async (data: {
    messageId: string;
    chatId: string;
    content: string;
  }) => {
    try {
      const { messageId, chatId, content } = data;
      
      // TODO: Validate edit permissions and time limits
      // TODO: Update message in database
      
      const editedMessage = {
        id: messageId,
        chatId,
        senderId: userId,
        content,
        isEdited: true,
        editedAt: new Date().toISOString()
      };

      // Broadcast to chat room
      io.to(`chat:${chatId}`).emit('message_edited', editedMessage);
      
      logger.info(`Message ${messageId} edited in chat ${chatId} by user ${userId}`);
    } catch (error) {
      logger.error('Error editing message:', error);
      socket.emit('error', { message: 'Failed to edit message' });
    }
  });

  // Handle message deletion
  socket.on('delete_message', async (data: {
    messageId: string;
    chatId: string;
  }) => {
    try {
      const { messageId, chatId } = data;
      
      // TODO: Validate delete permissions
      // TODO: Mark message as deleted in database
      
      const deletedMessage = {
        id: messageId,
        chatId,
        senderId: userId,
        isDeleted: true,
        deletedAt: new Date().toISOString()
      };

      // Broadcast to chat room
      io.to(`chat:${chatId}`).emit('message_deleted', deletedMessage);
      
      logger.info(`Message ${messageId} deleted in chat ${chatId} by user ${userId}`);
    } catch (error) {
      logger.error('Error deleting message:', error);
      socket.emit('error', { message: 'Failed to delete message' });
    }
  });

  // Handle message reactions
  socket.on('add_reaction', async (data: {
    messageId: string;
    chatId: string;
    emoji: string;
  }) => {
    try {
      const { messageId, chatId, emoji } = data;
      
      // TODO: Save reaction to database
      
      const reaction = {
        messageId,
        userId,
        emoji,
        timestamp: new Date().toISOString()
      };

      // Broadcast to chat room
      io.to(`chat:${chatId}`).emit('reaction_added', reaction);
      
      logger.info(`Reaction ${emoji} added to message ${messageId} by user ${userId}`);
    } catch (error) {
      logger.error('Error adding reaction:', error);
      socket.emit('error', { message: 'Failed to add reaction' });
    }
  });

  socket.on('remove_reaction', async (data: {
    messageId: string;
    chatId: string;
    emoji: string;
  }) => {
    try {
      const { messageId, chatId, emoji } = data;
      
      // TODO: Remove reaction from database
      
      const reaction = {
        messageId,
        userId,
        emoji,
        timestamp: new Date().toISOString()
      };

      // Broadcast to chat room
      io.to(`chat:${chatId}`).emit('reaction_removed', reaction);
      
      logger.info(`Reaction ${emoji} removed from message ${messageId} by user ${userId}`);
    } catch (error) {
      logger.error('Error removing reaction:', error);
      socket.emit('error', { message: 'Failed to remove reaction' });
    }
  });

  // Handle marking messages as read
  socket.on('mark_read', async (data: {
    chatId: string;
    messageId?: string; // Optional - if not provided, mark all as read
  }) => {
    try {
      const { chatId, messageId } = data;
      
      // TODO: Update read status in database
      
      const readReceipt = {
        userId,
        chatId,
        messageId,
        timestamp: new Date().toISOString()
      };

      // Notify sender
      socket.to(`chat:${chatId}`).emit('message_read', readReceipt);
      
      logger.info(`Messages marked as read in chat ${chatId} by user ${userId}`);
    } catch (error) {
      logger.error('Error marking messages as read:', error);
      socket.emit('error', { message: 'Failed to mark messages as read' });
    }
  });

  // Handle message forwarding
  socket.on('forward_message', async (data: {
    originalMessageId: string;
    originalChatId: string;
    targetChatId: string;
  }) => {
    try {
      const { originalMessageId, originalChatId, targetChatId } = data;
      
      // TODO: Get original message from database
      // TODO: Create forwarded message in database
      
      const forwardedMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        chatId: targetChatId,
        senderId: userId,
        originalMessageId,
        originalChatId,
        timestamp: new Date().toISOString(),
        isForwarded: true
      };

      // Broadcast to target chat
      io.to(`chat:${targetChatId}`).emit('new_message', forwardedMessage);
      
      logger.info(`Message ${originalMessageId} forwarded to chat ${targetChatId} by user ${userId}`);
    } catch (error) {
      logger.error('Error forwarding message:', error);
      socket.emit('error', { message: 'Failed to forward message' });
    }
  });
};
