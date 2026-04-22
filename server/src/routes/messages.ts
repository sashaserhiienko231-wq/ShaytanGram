import { Router } from 'express';
import { messageController } from '@/controllers/messageController';
import { authenticateToken } from '@/middleware/auth';
import { validateRequest } from '@/middleware/validation';
import { sendMessageSchema, updateMessageSchema } from '@/schemas/message';

const router = Router();

// All message routes require authentication
router.use(authenticateToken);

// Send message
router.post('/', validateRequest(sendMessageSchema), messageController.sendMessage);

// Get message by ID
router.get('/:id', messageController.getMessageById);

// Update message (edit)
router.put('/:id', validateRequest(updateMessageSchema), messageController.updateMessage);

// Delete message
router.delete('/:id', messageController.deleteMessage);

// Add reaction to message
router.post('/:id/reactions', messageController.addReaction);

// Remove reaction from message
router.delete('/:id/reactions/:emoji', messageController.removeReaction);

// Mark message as read
router.post('/:id/read', messageController.markAsRead);

// Get message reactions
router.get('/:id/reactions', messageController.getReactions);

// Forward message
router.post('/:id/forward', messageController.forwardMessage);

// Search messages in chat
router.get('/search', messageController.searchMessages);

export default router;
