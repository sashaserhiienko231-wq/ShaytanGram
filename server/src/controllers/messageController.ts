import { Response } from 'express';
import { db } from '@/config/database';
import { createError, asyncHandler } from '@/middleware/errorHandler';
import { AuthRequest } from '@/middleware/auth';
import { CreateMessageData, UpdateMessageData } from '@/models/Chat';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '@/utils/logger';

class MessageController {
  sendMessage = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.id;
    const messageData: CreateMessageData = req.body;

    // Check if user is participant in chat
    const participant = await db('chat_participants')
      .where({
        chat_id: messageData.chat_id,
        user_id: userId,
        is_banned: false
      })
      .first();

    if (!participant) {
      throw createError('Access denied or user is banned', 403);
    }

    // Create message
    const [message] = await db('messages')
      .insert({
        id: uuidv4(),
        chat_id: messageData.chat_id,
        sender_id: userId,
        content: messageData.content,
        type: messageData.type,
        file_url: messageData.file_url,
        file_name: messageData.file_name,
        file_size: messageData.file_size,
        mime_type: messageData.mime_type,
        reply_to_id: messageData.reply_to_id,
        is_edited: false,
        is_deleted: false
      })
      .returning('*');

    // Update chat's last message info
    await db('chats')
      .where({ id: messageData.chat_id })
      .update({
        last_message_id: message.id,
        last_message_at: new Date()
      });

    // Get sender info
    const sender = await db('users')
      .where({ id: userId })
      .select(['id', 'username', 'display_name', 'avatar_url'])
      .first();

    // Emit real-time message (WebSocket will handle this)
    // This would be integrated with the WebSocket service

    logger.info(`Message sent: ${message.id} in chat ${messageData.chat_id}`);

    res.status(201).json({
      message: {
        ...message,
        sender
      }
    });
  });

  getMessageById = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.id;

    const message = await db('messages')
      .where({ id, is_deleted: false })
      .first();

    if (!message) {
      throw createError('Message not found', 404);
    }

    // Check if user is participant in chat
    const participant = await db('chat_participants')
      .where({
        chat_id: message.chat_id,
        user_id: userId,
        is_banned: false
      })
      .first();

    if (!participant) {
      throw createError('Access denied', 403);
    }

    // Get sender info
    const sender = await db('users')
      .where({ id: message.sender_id })
      .select(['id', 'username', 'display_name', 'avatar_url'])
      .first();

    res.json({
      message: {
        ...message,
        sender
      }
    });
  });

  updateMessage = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.id;
    const updates: UpdateMessageData = req.body;

    // Get message
    const message = await db('messages')
      .where({ id, is_deleted: false })
      .first();

    if (!message) {
      throw createError('Message not found', 404);
    }

    // Check if user is the sender
    if (message.sender_id !== userId) {
      throw createError('Only message sender can edit message', 403);
    }

    // Check time limit for editing (e.g., 15 minutes)
    const editTimeLimit = 15 * 60 * 1000; // 15 minutes
    const timeSinceCreation = Date.now() - new Date(message.created_at).getTime();
    
    if (timeSinceCreation > editTimeLimit) {
      throw createError('Message can no longer be edited', 400);
    }

    // Update message
    const [updatedMessage] = await db('messages')
      .where({ id })
      .update({
        content: updates.content,
        is_edited: true,
        edited_at: new Date(),
        updated_at: new Date()
      })
      .returning('*');

    logger.info(`Message updated: ${id} by user ${userId}`);

    res.json({
      message: 'Message updated successfully',
      data: updatedMessage
    });
  });

  deleteMessage = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.id;

    // Get message
    const message = await db('messages')
      .where({ id, is_deleted: false })
      .first();

    if (!message) {
      throw createError('Message not found', 404);
    }

    // Check if user is the sender or chat admin
    const isAdmin = await db('chat_participants')
      .where({
        chat_id: message.chat_id,
        user_id: userId,
        role: 'admin'
      })
      .first();

    if (message.sender_id !== userId && !isAdmin) {
      throw createError('Only message sender or chat admin can delete message', 403);
    }

    // Soft delete message
    await db('messages')
      .where({ id })
      .update({
        is_deleted: true,
        deleted_at: new Date(),
        updated_at: new Date()
      });

    logger.info(`Message deleted: ${id} by user ${userId}`);

    res.json({ message: 'Message deleted successfully' });
  });

  addReaction = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { emoji } = req.body;
    const userId = req.user!.id;

    // Get message
    const message = await db('messages')
      .where({ id, is_deleted: false })
      .first();

    if (!message) {
      throw createError('Message not found', 404);
    }

    // Check if user is participant in chat
    const participant = await db('chat_participants')
      .where({
        chat_id: message.chat_id,
        user_id: userId,
        is_banned: false
      })
      .first();

    if (!participant) {
      throw createError('Access denied', 403);
    }

    // Check if reaction already exists
    const existingReaction = await db('message_reactions')
      .where({
        message_id: id,
        user_id: userId,
        emoji
      })
      .first();

    if (existingReaction) {
      throw createError('Reaction already exists', 409);
    }

    // Add reaction
    const [reaction] = await db('message_reactions')
      .insert({
        id: uuidv4(),
        message_id: id,
        user_id: userId,
        emoji
      })
      .returning('*');

    logger.info(`Reaction added: ${emoji} to message ${id} by user ${userId}`);

    res.status(201).json({
      message: 'Reaction added successfully',
      reaction
    });
  });

  removeReaction = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id, emoji } = req.params;
    const userId = req.user!.id;

    // Remove reaction
    const deleted = await db('message_reactions')
      .where({
        message_id: id,
        user_id: userId,
        emoji
      })
      .del();

    if (deleted === 0) {
      throw createError('Reaction not found', 404);
    }

    logger.info(`Reaction removed: ${emoji} from message ${id} by user ${userId}`);

    res.json({ message: 'Reaction removed successfully' });
  });

  markAsRead = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.id;

    // Get message
    const message = await db('messages')
      .where({ id, is_deleted: false })
      .first();

    if (!message) {
      throw createError('Message not found', 404);
    }

    // Update last read time for this chat
    await db('chat_participants')
      .where({
        chat_id: message.chat_id,
        user_id: userId
      })
      .update({
        last_read_at: new Date()
      });

    res.json({ message: 'Message marked as read' });
  });

  getReactions = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.id;

    // Get message
    const message = await db('messages')
      .where({ id, is_deleted: false })
      .first();

    if (!message) {
      throw createError('Message not found', 404);
    }

    // Check if user is participant in chat
    const participant = await db('chat_participants')
      .where({
        chat_id: message.chat_id,
        user_id: userId,
        is_banned: false
      })
      .first();

    if (!participant) {
      throw createError('Access denied', 403);
    }

    // Get reactions with user info
    const reactions = await db('message_reactions')
      .join('users', 'message_reactions.user_id', 'users.id')
      .where('message_reactions.message_id', id)
      .select([
        'message_reactions.emoji',
        'message_reactions.created_at',
        'users.id as user_id',
        'users.username',
        'users.display_name',
        'users.avatar_url'
      ])
      .orderBy('message_reactions.created_at');

    // Group reactions by emoji
    const groupedReactions = reactions.reduce((acc: any, reaction: any) => {
      if (!acc[reaction.emoji]) {
        acc[reaction.emoji] = {
          emoji: reaction.emoji,
          count: 0,
          users: []
        };
      }
      acc[reaction.emoji].count++;
      acc[reaction.emoji].users.push({
        id: reaction.user_id,
        username: reaction.username,
        display_name: reaction.display_name,
        avatar_url: reaction.avatar_url
      });
      return acc;
    }, {});

    res.json({
      reactions: Object.values(groupedReactions)
    });
  });

  forwardMessage = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { chat_id } = req.body;
    const userId = req.user!.id;

    // Get original message
    const originalMessage = await db('messages')
      .where({ id, is_deleted: false })
      .first();

    if (!originalMessage) {
      throw createError('Message not found', 404);
    }

    // Check if user is participant in target chat
    const participant = await db('chat_participants')
      .where({
        chat_id,
        user_id: userId,
        is_banned: false
      })
      .first();

    if (!participant) {
      throw createError('Access denied to target chat', 403);
    }

    // Create forwarded message
    const [forwardedMessage] = await db('messages')
      .insert({
        id: uuidv4(),
        chat_id,
        sender_id: userId,
        content: originalMessage.content,
        type: originalMessage.type,
        file_url: originalMessage.file_url,
        file_name: originalMessage.file_name,
        file_size: originalMessage.file_size,
        mime_type: originalMessage.mime_type,
        reply_to_id: null, // Forwarded messages don't reply to original
        is_edited: false,
        is_deleted: false
      })
      .returning('*');

    // Update chat's last message info
    await db('chats')
      .where({ id: chat_id })
      .update({
        last_message_id: forwardedMessage.id,
        last_message_at: new Date()
      });

    logger.info(`Message forwarded: ${id} to chat ${chat_id} by user ${userId}`);

    res.status(201).json({
      message: 'Message forwarded successfully',
      data: forwardedMessage
    });
  });

  searchMessages = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { chat_id, query, limit = 20, offset = 0 } = req.query as any;
    const userId = req.user!.id;

    // Check if user is participant in chat
    const participant = await db('chat_participants')
      .where({
        chat_id,
        user_id: userId,
        is_banned: false
      })
      .first();

    if (!participant) {
      throw createError('Access denied', 403);
    }

    // Search messages
    const messages = await db('messages')
      .where({ chat_id, is_deleted: false })
      .where('content', 'ilike', `%${query}%`)
      .orderBy('created_at', 'desc')
      .limit(parseInt(limit))
      .offset(parseInt(offset))
      .select([
        'id',
        'sender_id',
        'content',
        'type',
        'file_url',
        'file_name',
        'reply_to_id',
        'is_edited',
        'created_at'
      ]);

    // Get sender info
    const senderIds = [...new Set(messages.map((msg: any) => msg.sender_id))];
    const senders = await db('users')
      .whereIn('id', senderIds)
      .select(['id', 'username', 'display_name', 'avatar_url']);

    const sendersMap = senders.reduce((acc: any, sender: any) => {
      acc[sender.id] = sender;
      return acc;
    }, {});

    const messagesWithSenders = messages.map((message: any) => ({
      ...message,
      sender: sendersMap[message.sender_id]
    }));

    res.json({
      messages: messagesWithSenders,
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        total: messagesWithSenders.length
      }
    });
  });
}

export const messageController = new MessageController();
