export interface User {
  id: string;
  username: string;
  email: string;
  password_hash: string;
  display_name?: string;
  avatar_url?: string;
  bio?: string;
  phone?: string;
  is_verified: boolean;
  is_active: boolean;
  last_seen?: Date;
  online_status: 'online' | 'offline' | 'away';
  created_at: Date;
  updated_at: Date;
}

export interface CreateUserData {
  username: string;
  email: string;
  password: string;
  display_name?: string;
  phone?: string;
}

export interface UpdateUserData {
  display_name?: string;
  avatar_url?: string;
  bio?: string;
  phone?: string;
  online_status?: 'online' | 'offline' | 'away';
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface UserPublic {
  id: string;
  username: string;
  display_name?: string;
  avatar_url?: string;
  bio?: string;
  is_verified: boolean;
  online_status: 'online' | 'offline' | 'away';
  last_seen?: Date;
}
