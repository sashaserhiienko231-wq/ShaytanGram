import { Router } from 'express';
import { aiController } from '@/controllers/aiController';
import { asyncHandler } from '@/middleware/errorHandler';

const router = Router();

// Generate smart reply
router.post('/smart-reply', asyncHandler(aiController.generateSmartReply));

// Generate message summary
router.post('/summarize', asyncHandler(aiController.summarizeMessages));

// Analyze message sentiment
router.post('/sentiment', asyncHandler(aiController.analyzeSentiment));

// Detect spam/inappropriate content
router.post('/moderate', asyncHandler(aiController.moderateContent));

// Generate chat suggestions
router.post('/suggestions', asyncHandler(aiController.generateSuggestions));

// Auto-complete message
router.post('/autocomplete', asyncHandler(aiController.autocompleteMessage));

// Translate message
router.post('/translate', asyncHandler(aiController.translateMessage));

// Extract key topics from conversation
router.post('/topics', asyncHandler(aiController.extractTopics));

export { router as aiRoutes };
