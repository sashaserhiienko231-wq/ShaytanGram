import Joi from 'joi';

export const createChatSchema = Joi.object({
  type: Joi.string()
    .valid('direct', 'group', 'channel')
    .required()
    .messages({
      'any.only': 'Chat type must be one of: direct, group, channel',
      'any.required': 'Chat type is required'
    }),
  
  name: Joi.when('type', {
    is: Joi.string().valid('group', 'channel'),
    then: Joi.string()
      .min(1)
      .max(100)
      .required()
      .messages({
        'string.min': 'Chat name must be at least 1 character long',
        'string.max': 'Chat name must not exceed 100 characters',
        'any.required': 'Chat name is required for group and channel chats'
      }),
    otherwise: Joi.string().optional()
  }),
  
  description: Joi.string()
    .max(500)
    .optional()
    .messages({
      'string.max': 'Description must not exceed 500 characters'
    }),
  
  avatar_url: Joi.string()
    .uri()
    .optional()
    .messages({
      'string.uri': 'Avatar must be a valid URL'
    }),
  
  participant_ids: Joi.array()
    .items(Joi.string().uuid())
    .min(1)
    .max(100)
    .required()
    .messages({
      'array.min': 'At least one participant is required',
      'array.max': 'Cannot have more than 100 participants',
      'any.required': 'Participants are required'
    }),
  
  is_private: Joi.boolean()
    .default(false)
    .optional()
});

export const updateChatSchema = Joi.object({
  name: Joi.string()
    .min(1)
    .max(100)
    .optional()
    .messages({
      'string.min': 'Chat name must be at least 1 character long',
      'string.max': 'Chat name must not exceed 100 characters'
    }),
  
  description: Joi.string()
    .max(500)
    .optional()
    .allow('')
    .messages({
      'string.max': 'Description must not exceed 500 characters'
    }),
  
  avatar_url: Joi.string()
    .uri()
    .optional()
    .allow('')
    .messages({
      'string.uri': 'Avatar must be a valid URL'
    }),
  
  is_private: Joi.boolean()
    .optional()
});

export const addParticipantsSchema = Joi.object({
  participant_ids: Joi.array()
    .items(Joi.string().uuid())
    .min(1)
    .max(50)
    .required()
    .messages({
      'array.min': 'At least one participant is required',
      'array.max': 'Cannot add more than 50 participants at once',
      'any.required': 'Participant IDs are required'
    })
});
