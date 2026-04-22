import { Router } from 'express';
import { userController } from '@/controllers/userController';
import { authenticateToken } from '@/middleware/auth';
import { validateRequest } from '@/middleware/validation';
import { updateProfileSchema } from '@/schemas/user';

const router = Router();

// All user routes require authentication
router.use(authenticateToken);

// Get current user profile
router.get('/profile', userController.getProfile);

// Update user profile
router.put('/profile', validateRequest(updateProfileSchema), userController.updateProfile);

// Search users
router.get('/search', userController.searchUsers);

// Get user by ID
router.get('/:id', userController.getUserById);

// Update user online status
router.put('/status', userController.updateStatus);

// Get user's chats
router.get('/chats', userController.getUserChats);

// Block/unblock user
router.post('/:id/block', userController.blockUser);
router.delete('/:id/block', userController.unblockUser);

export default router;
