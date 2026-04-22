import { Router } from 'express';
import { chatController } from '@/controllers/chatController';
import { authenticateToken } from '@/middleware/auth';
import { validateRequest } from '@/middleware/validation';
import { createChatSchema, updateChatSchema } from '@/schemas/chat';

const router = Router();

// All chat routes require authentication
router.use(authenticateToken);

// Get all chats for current user
router.get('/', chatController.getUserChats);

// Create new chat
router.post('/', validateRequest(createChatSchema), chatController.createChat);

// Get chat by ID
router.get('/:id', chatController.getChatById);

// Update chat
router.put('/:id', validateRequest(updateChatSchema), chatController.updateChat);

// Delete chat
router.delete('/:id', chatController.deleteChat);

// Add participants to group chat
router.post('/:id/participants', chatController.addParticipants);

// Remove participants from group chat
router.delete('/:id/participants/:userId', chatController.removeParticipant);

// Leave chat
router.post('/:id/leave', chatController.leaveChat);

// Get chat messages
router.get('/:id/messages', chatController.getChatMessages);

// Mark chat as read
router.post('/:id/read', chatController.markAsRead);

// Get chat participants
router.get('/:id/participants', chatController.getParticipants);

export default router;
