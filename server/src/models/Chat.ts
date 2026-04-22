import { UserPublic } from './User';

export interface Chat {
  id: string;
  name?: string;
  type: 'direct' | 'group' | 'channel';
  description?: string;
  avatar_url?: string;
  created_by: string;
  is_private: boolean;
  is_encrypted: boolean;
  last_message_id?: string;
  last_message_at?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface CreateChatData {
  type: 'direct' | 'group' | 'channel';
  name?: string;
  description?: string;
  avatar_url?: string;
  participant_ids: string[];
  is_private?: boolean;
}

export interface UpdateChatData {
  name?: string;
  description?: string;
  avatar_url?: string;
  is_private?: boolean;
}

export interface ChatParticipant {
  id: string;
  chat_id: string;
  user_id: string;
  role: 'admin' | 'moderator' | 'member';
  joined_at: Date;
  last_read_at?: Date;
  is_muted: boolean;
  is_banned: boolean;
}

export interface ChatWithParticipants extends Chat {
  participants: (ChatParticipant & { user: UserPublic })[];
}

export interface ChatMessage {
  id: string;
  chat_id: string;
  sender_id: string;
  content: string;
  type: 'text' | 'image' | 'file' | 'voice' | 'video';
  file_url?: string;
  file_name?: string;
  file_size?: number;
  mime_type?: string;
  reply_to_id?: string;
  is_edited: boolean;
  edited_at?: Date;
  is_deleted: boolean;
  deleted_at?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface MessageReaction {
  id: string;
  message_id: string;
  user_id: string;
  emoji: string;
  created_at: Date;
}

export interface CreateMessageData {
  chat_id: string;
  content: string;
  type: 'text' | 'image' | 'file' | 'voice' | 'video';
  file_url?: string;
  file_name?: string;
  file_size?: number;
  mime_type?: string;
  reply_to_id?: string;
}

export interface UpdateMessageData {
  content?: string;
  is_edited?: boolean;
}
