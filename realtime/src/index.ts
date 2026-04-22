import { createServer } from 'http';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import { logger } from '@/utils/logger';
import { setupRedis } from '@/config/redis';
import { authenticateSocket } from '@/middleware/auth';
import { handleConnection } from '@/handlers/connectionHandler';
import { handleMessageEvents } from '@/handlers/messageHandler';
import { handleChatEvents } from '@/handlers/chatHandler';
import { handleUserEvents } from '@/handlers/userHandler';

dotenv.config();

const httpServer = createServer();
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  },
  transports: ['websocket', 'polling']
});

const PORT = process.env.WS_PORT || 3001;

// Middleware for authentication
io.use(authenticateSocket);

// Main connection handler
io.on('connection', (socket) => {
  logger.info(`User connected: ${socket.userId} (${socket.id})`);

  // Handle connection setup
  handleConnection(socket, io);

  // Register event handlers
  handleMessageEvents(socket, io);
  handleChatEvents(socket, io);
  handleUserEvents(socket, io);

  // Handle disconnection
  socket.on('disconnect', (reason) => {
    logger.info(`User disconnected: ${socket.userId} (${socket.id}) - ${reason}`);
    
    // Update user online status
    socket.emit('user:offline', {
      userId: socket.userId,
      lastSeen: new Date().toISOString()
    });
  });
});

async function startServer() {
  try {
    // Initialize Redis
    await setupRedis();
    logger.info('Redis connected successfully');

    // Start server
    httpServer.listen(PORT, () => {
      logger.info(`WebSocket server running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    logger.error('Failed to start WebSocket server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  httpServer.close(() => {
    logger.info('WebSocket server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  httpServer.close(() => {
    logger.info('WebSocket server closed');
    process.exit(0);
  });
});

startServer();

export { io };
