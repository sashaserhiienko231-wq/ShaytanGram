import { Response } from 'express';
import { db } from '@/config/database';
import { createError, asyncHandler } from '@/middleware/errorHandler';
import { AuthRequest } from '@/middleware/auth';
import { CreateChatData, UpdateChatData } from '@/models/Chat';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '@/utils/logger';

class ChatController {
  getUserChats = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.id;
    const { limit = 20, offset = 0 } = req.query as any;

    const chats = await db('chats')
      .join('chat_participants', 'chats.id', 'chat_participants.chat_id')
      .where('chat_participants.user_id', userId)
      .whereNot('chat_participants.is_banned', true)
      .select([
        'chats.id',
        'chats.name',
        'chats.type',
        'chats.description',
        'chats.avatar_url',
        'chats.last_message_at',
        'chats.is_private',
        'chats.is_encrypted',
        'chat_participants.role',
        'chat_participants.last_read_at',
        'chat_participants.is_muted',
        'chat_participants.joined_at'
      ])
      .orderBy('chats.last_message_at', 'desc')
      .limit(parseInt(limit))
      .offset(parseInt(offset));

    // Get participants for each chat
    const chatIds = chats.map(chat => chat.id);
    const participants = await db('chat_participants')
      .join('users', 'chat_participants.user_id', 'users.id')
      .whereIn('chat_participants.chat_id', chatIds)
      .select([
        'chat_participants.chat_id',
        'chat_participants.user_id',
        'chat_participants.role',
        'chat_participants.joined_at',
        'users.username',
        'users.display_name',
        'users.avatar_url',
        'users.online_status'
      ]);

    // Group participants by chat
    const participantsByChat = participants.reduce((acc: any, participant: any) => {
      if (!acc[participant.chat_id]) {
        acc[participant.chat_id] = [];
      }
      acc[participant.chat_id].push(participant);
      return acc;
    }, {});

    // Get unread message counts
    const unreadCounts = await db('messages')
      .join('chat_participants', 'messages.chat_id', 'chat_participants.chat_id')
      .whereIn('messages.chat_id', chatIds)
      .where('chat_participants.user_id', userId)
      .whereRaw('messages.created_at > chat_participants.last_read_at OR chat_participants.last_read_at IS NULL')
      .where('messages.is_deleted', false)
      .select('messages.chat_id')
      .count('* as unread_count')
      .groupBy('messages.chat_id');

    const unreadCountsMap = unreadCounts.reduce((acc: any, count: any) => {
      acc[count.chat_id] = parseInt(count.unread_count);
      return acc;
    }, {});

    // Combine all data
    const chatsWithDetails = chats.map((chat: any) => ({
      ...chat,
      participants: participantsByChat[chat.id] || [],
      unread_count: unreadCountsMap[chat.id] || 0
    }));

    res.json({
      chats: chatsWithDetails,
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        total: chatsWithDetails.length
      }
    });
  });

  createChat = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.id;
    const chatData: CreateChatData = req.body;

    // Validate participants
    if (chatData.type === 'direct' && chatData.participant_ids.length !== 1) {
      throw createError('Direct chat must have exactly one participant', 400);
    }

    if (chatData.type === 'group' && chatData.participant_ids.length < 2) {
      throw createError('Group chat must have at least 2 other participants', 400);
    }

    // Check if direct chat already exists
    if (chatData.type === 'direct') {
      const existingChat = await db('chats')
        .join('chat_participants as cp1', 'chats.id', 'cp1.chat_id')
        .join('chat_participants as cp2', 'chats.id', 'cp2.chat_id')
        .where('chats.type', 'direct')
        .where('cp1.user_id', userId)
        .where('cp2.user_id', chatData.participant_ids[0])
        .where('cp1.user_id', '!=', 'cp2.user_id')
        .first();

      if (existingChat) {
        throw createError('Direct chat already exists', 409);
      }
    }

    // Create chat
    const [chat] = await db('chats')
      .insert({
        id: uuidv4(),
        type: chatData.type,
        name: chatData.name,
        description: chatData.description,
        avatar_url: chatData.avatar_url,
        created_by: userId,
        is_private: chatData.is_private || false,
        is_encrypted: true
      })
      .returning('*');

    // Add participants
    const allParticipants = [userId, ...chatData.participant_ids];
    const participantsData = allParticipants.map((participantId, index) => ({
      id: uuidv4(),
      chat_id: chat.id,
      user_id: participantId,
      role: index === 0 ? 'admin' : 'member', // Creator is admin
      joined_at: new Date(),
      is_muted: false,
      is_banned: false
    }));

    await db('chat_participants').insert(participantsData);

    // Get created chat with participants
    const createdChat = await this.getChatByIdInternal(chat.id, userId);

    logger.info(`Chat created: ${chat.id} by user ${userId}`);

    res.status(201).json({
      message: 'Chat created successfully',
      chat: createdChat
    });
  });

  getChatById = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.id;

    const chat = await this.getChatByIdInternal(id, userId);

    if (!chat) {
      throw createError('Chat not found', 404);
    }

    res.json({ chat });
  });

  private async getChatByIdInternal(chatId: string, userId: string) {
    const chat = await db('chats')
      .join('chat_participants', 'chats.id', 'chat_participants.chat_id')
      .where('chats.id', chatId)
      .where('chat_participants.user_id', userId)
      .whereNot('chat_participants.is_banned', true)
      .first();

    if (!chat) {
      return null;
    }

    // Get participants
    const participants = await db('chat_participants')
      .join('users', 'chat_participants.user_id', 'users.id')
      .where('chat_participants.chat_id', chatId)
      .whereNot('chat_participants.is_banned', true)
      .select([
        'chat_participants.user_id',
        'chat_participants.role',
        'chat_participants.joined_at',
        'chat_participants.last_read_at',
        'chat_participants.is_muted',
        'users.username',
        'users.display_name',
        'users.avatar_url',
        'users.online_status',
        'users.is_verified'
      ]);

    return {
      ...chat,
      participants
    };
  }

  updateChat = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.id;
    const updates: UpdateChatData = req.body;

    // Check if user is admin
    const participant = await db('chat_participants')
      .where({ chat_id: id, user_id: userId, role: 'admin' })
      .first();

    if (!participant) {
      throw createError('Only admins can update chat', 403);
    }

    const [updatedChat] = await db('chats')
      .where({ id })
      .update({
        ...updates,
        updated_at: new Date()
      })
      .returning('*');

    logger.info(`Chat updated: ${id} by user ${userId}`);

    res.json({
      message: 'Chat updated successfully',
      chat: updatedChat
    });
  });

  deleteChat = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.id;

    // Check if user is admin or chat creator
    const chat = await db('chats')
      .where({ id, created_by: userId })
      .first();

    if (!chat) {
      throw createError('Only chat creator can delete chat', 403);
    }

    // Soft delete chat
    await db('chats')
      .where({ id })
      .update({
        is_deleted: true,
        deleted_at: new Date()
      });

    logger.info(`Chat deleted: ${id} by user ${userId}`);

    res.json({ message: 'Chat deleted successfully' });
  });

  addParticipants = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { participant_ids } = req.body;
    const userId = req.user!.id;

    // Check if user is admin
    const participant = await db('chat_participants')
      .where({ chat_id: id, user_id: userId })
      .whereIn('role', ['admin', 'moderator'])
      .first();

    if (!participant) {
      throw createError('Only admins and moderators can add participants', 403);
    }

    // Add new participants
    const newParticipants = participant_ids.map((participantId: string) => ({
      id: uuidv4(),
      chat_id: id,
      user_id: participantId,
      role: 'member',
      joined_at: new Date(),
      is_muted: false,
      is_banned: false
    }));

    await db('chat_participants').insert(newParticipants);

    logger.info(`Participants added to chat ${id}: ${participant_ids.join(', ')}`);

    res.json({ message: 'Participants added successfully' });
  });

  removeParticipant = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id, userId: participantId } = req.params;
    const currentUserId = req.user!.id;

    // Check if user is admin or removing themselves
    if (currentUserId !== participantId) {
      const participant = await db('chat_participants')
        .where({ chat_id: id, user_id: currentUserId })
        .whereIn('role', ['admin', 'moderator'])
        .first();

      if (!participant) {
        throw createError('Only admins and moderators can remove participants', 403);
      }
    }

    await db('chat_participants')
      .where({ chat_id: id, user_id: participantId })
      .del();

    logger.info(`Participant ${participantId} removed from chat ${id}`);

    res.json({ message: 'Participant removed successfully' });
  });

  leaveChat = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.id;

    await db('chat_participants')
      .where({ chat_id: id, user_id: userId })
      .del();

    logger.info(`User ${userId} left chat ${id}`);

    res.json({ message: 'Left chat successfully' });
  });

  getChatMessages = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.id;
    const { limit = 50, offset = 0 } = req.query as any;

    // Check if user is participant
    const participant = await db('chat_participants')
      .where({ chat_id: id, user_id: userId })
      .first();

    if (!participant) {
      throw createError('Access denied', 403);
    }

    const messages = await db('messages')
      .where({ chat_id: id })
      .where('is_deleted', false)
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
        'file_size',
        'mime_type',
        'reply_to_id',
        'is_edited',
        'edited_at',
        'created_at'
      ]);

    // Get sender information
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
      messages: messagesWithSenders.reverse(), // Reverse to show oldest first
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        total: messagesWithSenders.length
      }
    });
  });

  markAsRead = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.id;

    await db('chat_participants')
      .where({ chat_id: id, user_id: userId })
      .update({
        last_read_at: new Date()
      });

    res.json({ message: 'Chat marked as read' });
  });

  getParticipants = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const userId = req.user!.id;

    // Check if user is participant
    const participant = await db('chat_participants')
      .where({ chat_id: id, user_id: userId })
      .first();

    if (!participant) {
      throw createError('Access denied', 403);
    }

    const participants = await db('chat_participants')
      .join('users', 'chat_participants.user_id', 'users.id')
      .where('chat_participants.chat_id', id)
      .whereNot('chat_participants.is_banned', true)
      .select([
        'chat_participants.user_id',
        'chat_participants.role',
        'chat_participants.joined_at',
        'chat_participants.last_read_at',
        'chat_participants.is_muted',
        'users.username',
        'users.display_name',
        'users.avatar_url',
        'users.online_status',
        'users.is_verified'
      ]);

    res.json({ participants });
  });
}

export const chatController = new ChatController();
