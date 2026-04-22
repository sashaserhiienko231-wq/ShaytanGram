import Joi from 'joi';

export const sendMessageSchema = Joi.object({
  chat_id: Joi.string()
    .uuid()
    .required()
    .messages({
      'string.guid': 'Invalid chat ID format',
      'any.required': 'Chat ID is required'
    }),
  
  content: Joi.when('type', {
    is: Joi.string().valid('text'),
    then: Joi.string()
      .min(1)
      .max(4000)
      .required()
      .messages({
        'string.min': 'Message content must be at least 1 character long',
        'string.max': 'Message content must not exceed 4000 characters',
        'any.required': 'Message content is required for text messages'
      }),
    otherwise: Joi.string().optional()
  }),
  
  type: Joi.string()
    .valid('text', 'image', 'file', 'voice', 'video')
    .required()
    .messages({
      'any.only': 'Message type must be one of: text, image, file, voice, video',
      'any.required': 'Message type is required'
    }),
  
  file_url: Joi.when('type', {
    is: Joi.string().valid('image', 'file', 'voice', 'video'),
    then: Joi.string()
      .uri()
      .required()
      .messages({
        'string.uri': 'File URL must be a valid URL',
        'any.required': 'File URL is required for non-text messages'
      }),
    otherwise: Joi.string().optional()
  }),
  
  file_name: Joi.when('type', {
    is: Joi.string().valid('image', 'file', 'voice', 'video'),
    then: Joi.string()
      .min(1)
      .max(255)
      .required()
      .messages({
        'string.min': 'File name must be at least 1 character long',
        'string.max': 'File name must not exceed 255 characters',
        'any.required': 'File name is required for non-text messages'
      }),
    otherwise: Joi.string().optional()
  }),
  
  file_size: Joi.when('type', {
    is: Joi.string().valid('image', 'file', 'voice', 'video'),
    then: Joi.number()
      .integer()
      .min(1)
      .max(104857600) // 100MB max
      .required()
      .messages({
        'number.integer': 'File size must be an integer',
        'number.min': 'File size must be at least 1 byte',
        'number.max': 'File size must not exceed 100MB',
        'any.required': 'File size is required for non-text messages'
      }),
    otherwise: Joi.number().optional()
  }),
  
  mime_type: Joi.when('type', {
    is: Joi.string().valid('image', 'file', 'voice', 'video'),
    then: Joi.string()
      .required()
      .messages({
        'any.required': 'MIME type is required for non-text messages'
      }),
    otherwise: Joi.string().optional()
  }),
  
  reply_to_id: Joi.string()
    .uuid()
    .optional()
    .messages({
      'string.guid': 'Invalid reply-to message ID format'
    })
});

export const updateMessageSchema = Joi.object({
  content: Joi.string()
    .min(1)
    .max(4000)
    .required()
    .messages({
      'string.min': 'Message content must be at least 1 character long',
      'string.max': 'Message content must not exceed 4000 characters',
      'any.required': 'Message content is required'
    }),
  
  is_edited: Joi.boolean()
    .default(true)
    .optional()
});

export const addReactionSchema = Joi.object({
  emoji: Joi.string()
    .required()
    .messages({
      'any.required': 'Emoji is required'
    })
});

export const searchMessagesSchema = Joi.object({
  chat_id: Joi.string()
    .uuid()
    .required()
    .messages({
      'string.guid': 'Invalid chat ID format',
      'any.required': 'Chat ID is required'
    }),
  
  query: Joi.string()
    .min(1)
    .max(100)
    .required()
    .messages({
      'string.min': 'Search query must be at least 1 character long',
      'string.max': 'Search query must not exceed 100 characters',
      'any.required': 'Search query is required'
    }),
  
  limit: Joi.number()
    .integer()
    .min(1)
    .max(50)
    .default(20)
    .optional()
    .messages({
      'number.integer': 'Limit must be an integer',
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit must not exceed 50'
    }),
  
  offset: Joi.number()
    .integer()
    .min(0)
    .default(0)
    .optional()
    .messages({
      'number.integer': 'Offset must be an integer',
      'number.min': 'Offset must be at least 0'
    })
});
