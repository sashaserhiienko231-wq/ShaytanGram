import { Request, Response } from 'express';
import { createError, asyncHandler } from '@/middleware/errorHandler';
import { openaiService } from '@/services/openaiService';
import { nlpService } from '@/services/nlpService';
import { moderationService } from '@/services/moderationService';
import { logger } from '@/utils/logger';

class AIController {
  generateSmartReply = asyncHandler(async (req: Request, res: Response) => {
    const { message, context, chatType } = req.body;

    if (!message) {
      throw createError('Message is required', 400);
    }

    try {
      const smartReply = await openaiService.generateSmartReply({
        message,
        context: context || [],
        chatType: chatType || 'direct'
      });

      logger.info(`Smart reply generated for message: ${message.substring(0, 50)}...`);

      res.json({
        success: true,
        reply: smartReply
      });
    } catch (error) {
      logger.error('Error generating smart reply:', error);
      throw createError('Failed to generate smart reply', 500);
    }
  });

  summarizeMessages = asyncHandler(async (req: Request, res: Response) => {
    const { messages, maxLength = 100 } = req.body;

    if (!messages || !Array.isArray(messages)) {
      throw createError('Messages array is required', 400);
    }

    try {
      const summary = await openaiService.summarizeMessages(messages, maxLength);

      logger.info(`Generated summary for ${messages.length} messages`);

      res.json({
        success: true,
        summary
      });
    } catch (error) {
      logger.error('Error summarizing messages:', error);
      throw createError('Failed to summarize messages', 500);
    }
  });

  analyzeSentiment = asyncHandler(async (req: Request, res: Response) => {
    const { text } = req.body;

    if (!text) {
      throw createError('Text is required', 400);
    }

    try {
      const sentiment = await nlpService.analyzeSentiment(text);

      logger.info(`Sentiment analysis completed for: ${text.substring(0, 50)}...`);

      res.json({
        success: true,
        sentiment
      });
    } catch (error) {
      logger.error('Error analyzing sentiment:', error);
      throw createError('Failed to analyze sentiment', 500);
    }
  });

  moderateContent = asyncHandler(async (req: Request, res: Response) => {
    const { content, context } = req.body;

    if (!content) {
      throw createError('Content is required', 400);
    }

    try {
      const moderation = await moderationService.moderateContent(content, context);

      logger.info(`Content moderation completed for: ${content.substring(0, 50)}...`);

      res.json({
        success: true,
        moderation
      });
    } catch (error) {
      logger.error('Error moderating content:', error);
      throw createError('Failed to moderate content', 500);
    }
  });

  generateSuggestions = asyncHandler(async (req: Request, res: Response) => {
    const { context, type = 'general' } = req.body;

    if (!context) {
      throw createError('Context is required', 400);
    }

    try {
      const suggestions = await openaiService.generateSuggestions(context, type);

      logger.info(`Generated ${suggestions.length} suggestions of type: ${type}`);

      res.json({
        success: true,
        suggestions
      });
    } catch (error) {
      logger.error('Error generating suggestions:', error);
      throw createError('Failed to generate suggestions', 500);
    }
  });

  autocompleteMessage = asyncHandler(async (req: Request, res: Response) => {
    const { partial, context } = req.body;

    if (!partial) {
      throw createError('Partial message is required', 400);
    }

    try {
      const completions = await openaiService.autocompleteMessage(partial, context);

      logger.info(`Generated ${completions.length} completions for: ${partial.substring(0, 20)}...`);

      res.json({
        success: true,
        completions
      });
    } catch (error) {
      logger.error('Error generating completions:', error);
      throw createError('Failed to generate completions', 500);
    }
  });

  translateMessage = asyncHandler(async (req: Request, res: Response) => {
    const { text, targetLanguage, sourceLanguage } = req.body;

    if (!text || !targetLanguage) {
      throw createError('Text and target language are required', 400);
    }

    try {
      const translation = await openaiService.translateMessage(text, targetLanguage, sourceLanguage);

      logger.info(`Translated text to ${targetLanguage}: ${text.substring(0, 50)}...`);

      res.json({
        success: true,
        translation
      });
    } catch (error) {
      logger.error('Error translating message:', error);
      throw createError('Failed to translate message', 500);
    }
  });

  extractTopics = asyncHandler(async (req: Request, res: Response) => {
    const { messages, maxTopics = 5 } = req.body;

    if (!messages || !Array.isArray(messages)) {
      throw createError('Messages array is required', 400);
    }

    try {
      const topics = await nlpService.extractTopics(messages, maxTopics);

      logger.info(`Extracted ${topics.length} topics from ${messages.length} messages`);

      res.json({
        success: true,
        topics
      });
    } catch (error) {
      logger.error('Error extracting topics:', error);
      throw createError('Failed to extract topics', 500);
    }
  });
}

export const aiController = new AIController();
