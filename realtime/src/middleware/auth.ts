import { Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { logger } from '@/utils/logger';

interface AuthenticatedSocket extends Socket {
  userId: string;
  username: string;
}

export const authenticateSocket = async (socket: Socket, next: Function) => {
  try {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error('Authentication token required'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string };
    
    // Attach user info to socket
    (socket as AuthenticatedSocket).userId = decoded.userId;
    
    // TODO: You could fetch user info from database here
    // const user = await getUserById(decoded.userId);
    // (socket as AuthenticatedSocket).username = user.username;

    logger.info(`Socket authenticated: ${socket.id} for user ${decoded.userId}`);
    next();
  } catch (error) {
    logger.error('Socket authentication failed:', error);
    next(new Error('Invalid authentication token'));
  }
};

export type { AuthenticatedSocket };
