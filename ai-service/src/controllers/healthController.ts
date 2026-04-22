import { Request, Response } from 'express';
import { createError, asyncHandler } from '@/middleware/errorHandler';
import { getRedisClient } from '@/config/redis';
import { logger } from '@/utils/logger';

class HealthController {
  getStatus = asyncHandler(async (req: Request, res: Response) => {
    res.json({
      status: 'healthy',
      service: 'ai-service',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    });
  });

  getDetailedStatus = asyncHandler(async (req: Request, res: Response) => {
    try {
      const redis = getRedisClient();
      const redisStatus = redis.isOpen ? 'connected' : 'disconnected';
      
      const status = {
        status: 'healthy',
        service: 'ai-service',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        version: process.env.npm_package_version || '1.0.0',
        environment: process.env.NODE_ENV || 'development',
        dependencies: {
          redis: redisStatus,
          openai: process.env.OPENAI_API_KEY ? 'configured' : 'not configured'
        },
        memory: {
          used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
          total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
          rss: Math.round(process.memoryUsage().rss / 1024 / 1024)
        }
      };

      res.json(status);
    } catch (error) {
      logger.error('Error getting detailed health status:', error);
      throw createError('Health check failed', 500);
    }
  });

  getAIStatus = asyncHandler(async (req: Request, res: Response) => {
    try {
      const openaiConfigured = !!process.env.OPENAI_API_KEY;
      const redis = getRedisClient();
      const redisConnected = redis.isOpen;

      const aiStatus = {
        service: 'ai-service',
        timestamp: new Date().toISOString(),
        capabilities: {
          smart_replies: openaiConfigured,
          summarization: openaiConfigured,
          sentiment_analysis: true,
          content_moderation: true,
          translation: openaiConfigured,
          topic_extraction: true
        },
        configuration: {
          openai_api_key: openaiConfigured,
          redis_connected: redisConnected,
          model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo'
        },
        status: (openaiConfigured && redisConnected) ? 'ready' : 'degraded'
      };

      res.json(aiStatus);
    } catch (error) {
      logger.error('Error getting AI status:', error);
      throw createError('AI status check failed', 500);
    }
  });
}

export const healthController = new HealthController();
