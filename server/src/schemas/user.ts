import Joi from 'joi';

export const updateProfileSchema = Joi.object({
  display_name: Joi.string()
    .min(1)
    .max(50)
    .optional()
    .messages({
      'string.min': 'Display name must be at least 1 character long',
      'string.max': 'Display name must not exceed 50 characters'
    }),
  
  avatar_url: Joi.string()
    .uri()
    .optional()
    .messages({
      'string.uri': 'Avatar must be a valid URL'
    }),
  
  bio: Joi.string()
    .max(500)
    .optional()
    .messages({
      'string.max': 'Bio must not exceed 500 characters'
    }),
  
  phone: Joi.string()
    .pattern(new RegExp('^\\+?[1-9]\\d{1,14}$'))
    .optional()
    .allow('')
    .messages({
      'string.pattern.base': 'Please provide a valid phone number'
    }),
  
  online_status: Joi.string()
    .valid('online', 'offline', 'away')
    .optional()
    .messages({
      'any.only': 'Online status must be one of: online, offline, away'
    })
});

export const searchUsersSchema = Joi.object({
  query: Joi.string()
    .min(1)
    .max(50)
    .required()
    .messages({
      'string.min': 'Search query must be at least 1 character long',
      'string.max': 'Search query must not exceed 50 characters',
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
