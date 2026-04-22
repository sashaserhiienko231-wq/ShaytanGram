import { Router } from 'express';
import { healthController } from '@/controllers/healthController';
import { asyncHandler } from '@/middleware/errorHandler';

const router = Router();

// Basic health check
router.get('/status', asyncHandler(healthController.getStatus));

// Detailed health check with dependencies
router.get('/detailed', asyncHandler(healthController.getDetailedStatus));

// AI service specific health
router.get('/ai', asyncHandler(healthController.getAIStatus));

export { router as healthRoutes };
