# ShaytanGram Architecture

## Overview

ShaytanGram is a production-grade messenger system built with a microservices architecture. The system is designed to be scalable, secure, and maintainable with end-to-end encryption and real-time communication capabilities.

## System Architecture

```
ShaytanGram/
.
+-- server/                 # Backend API Server
|   +-- src/
|   |   +-- controllers/     # API Controllers
|   |   +-- middleware/      # Auth, validation, rate limiting
|   |   +-- models/         # Data models
|   |   +-- routes/         # API routes
|   |   +-- services/       # Business logic
|   |   +-- utils/          # Utilities
|   +-- migrations/         # Database migrations
|   +-- Dockerfile
|   +-- package.json
|
+-- client/                 # Web Client (React)
|   +-- src/
|   |   +-- components/    # UI Components
|   |   +-- pages/          # Page components
|   |   +-- hooks/          # Custom hooks
|   |   +-- services/       # API services
|   |   +-- store/          # State management
|   +-- Dockerfile
|   +-- package.json
|
+-- mobile/                # Flutter Mobile App
|   +-- lib/
|   |   +-- src/
|   |   |   +-- core/       # Core services
|   |   |   +-- data/       # Data layer
|   |   |   +-- domain/     # Domain models
|   |   |   +-- presentation/ # UI layer
|   +-- android/
|   +-- ios/
|   +-- pubspec.yaml
|
+-- realtime/               # WebSocket Server
|   +-- src/
|   |   +-- handlers/      # Socket event handlers
|   |   +-- middleware/    # Auth middleware
|   |   +-- utils/         # Utilities
|   +-- Dockerfile
|   +-- package.json
|
+-- ai-service/             # AI Service
|   +-- src/
|   |   +-- controllers/  # AI API controllers
|   |   +-- services/      # AI services (OpenAI, NLP)
|   |   +-- middleware/    # Error handling
|   +-- Dockerfile
|   +-- package.json
|
+-- infra/                  # Infrastructure
|   +-- docker-compose.yml
|   +-- nginx/
|   +-- k8s/              # Kubernetes configs
|
+-- docs/                   # Documentation
```

## Technology Stack

### Backend (Node.js/TypeScript)
- **Framework**: Express.js
- **Database**: PostgreSQL with Knex.js
- **Cache**: Redis
- **Authentication**: JWT with refresh tokens
- **File Storage**: Local storage with Sharp for image processing
- **Real-time**: Socket.IO
- **Security**: Helmet, CORS, rate limiting

### Frontend (React/TypeScript)
- **Framework**: React 18 with TypeScript
- **State Management**: Zustand
- **UI**: TailwindCSS with shadcn/ui components
- **HTTP Client**: Axios with React Query
- **Real-time**: Socket.IO client

### Mobile (Flutter)
- **Framework**: Flutter 3.x
- **State Management**: BLoC pattern
- **Local Storage**: Hive, SharedPreferences
- **HTTP Client**: Dio with Retrofit
- **Real-time**: Socket.IO client
- **Push Notifications**: Firebase Cloud Messaging

### Real-time Service (Node.js)
- **Framework**: Socket.IO
- **Authentication**: JWT verification
- **State Management**: Redis for connection tracking
- **Scaling**: Horizontal scaling with Redis adapter

### AI Service (Node.js)
- **AI Models**: OpenAI GPT API
- **NLP**: Natural.js, Compromise
- **Content Moderation**: Custom rules + OpenAI
- **Sentiment Analysis**: Sentiment.js

## Data Flow

### Authentication Flow
1. User provides credentials to `/api/auth/login`
2. Server validates credentials and issues JWT + refresh token
3. Client stores tokens and includes JWT in subsequent requests
4. WebSocket connections authenticate using JWT token
5. Refresh tokens are used to obtain new access tokens

### Message Flow
1. Client sends message via HTTP API to `/api/messages`
2. Server validates and stores message in PostgreSQL
3. Server emits message via WebSocket to chat room
4. Real-time service handles message delivery to online users
5. Offline users receive messages when they reconnect

### File Upload Flow
1. Client uploads file to `/api/files/upload`
2. Server validates file type and size
3. File is stored locally with hash-based naming
4. Thumbnail generated for images using Sharp
5. File metadata stored in database
6. URL returned to client for display

## Security Architecture

### Authentication & Authorization
- JWT with short-lived access tokens (15 minutes)
- Refresh tokens with 7-day expiration
- Token blacklisting on logout
- Role-based access control

### Data Protection
- Password hashing with bcrypt (12 rounds)
- Rate limiting with Redis
- Input validation with Joi
- SQL injection prevention with parameterized queries
- XSS protection with Helmet

### End-to-End Encryption (Planned)
- X3DH key exchange protocol
- AES-GCM message encryption
- Double Ratchet for forward secrecy
- Zero-knowledge architecture

## Database Schema

### Core Tables
- **users**: User profiles and authentication
- **chats**: Chat metadata (direct, group, channel)
- **chat_participants**: Chat membership and roles
- **messages**: Message content and metadata
- **message_reactions**: Message reactions
- **files**: File metadata and storage info
- **refresh_tokens**: Token management

### Indexes
- User lookup by email/username
- Message sorting by timestamp
- Chat participant lookups
- File hash deduplication

## Real-time Architecture

### WebSocket Events
- **Connection**: Authentication, room management
- **Messages**: Send, edit, delete, reactions
- **Chat**: Create, update, add/remove participants
- **User**: Status updates, presence, typing indicators
- **Presence**: Online/offline status, last seen

### Scaling Strategy
- Horizontal scaling with Redis adapter
- Connection stickiness using user ID mapping
- Room-based message broadcasting
- Graceful degradation on connection loss

## AI Integration

### Features
- **Smart Replies**: Contextual message suggestions
- **Summarization**: Chat thread summaries
- **Sentiment Analysis**: Message tone detection
- **Content Moderation**: Automated content filtering
- **Translation**: Multi-language support
- **Topic Extraction**: Conversation themes

### Implementation
- OpenAI GPT for advanced features
- Local NLP for basic processing
- Caching with Redis for performance
- Fallback mechanisms for reliability

## Deployment Architecture

### Development
- Docker Compose for local development
- Hot reloading with nodemon
- Database migrations with Knex
- Environment-specific configurations

### Production
- Docker containers for all services
- Nginx reverse proxy with SSL
- PostgreSQL and Redis containers
- Health checks and monitoring
- Automated backups

### Scaling
- Horizontal scaling for all services
- Load balancing with Nginx
- Database connection pooling
- Redis clustering for session storage
- CDN integration for static assets

## Monitoring & Logging

### Logging
- Winston structured logging
- Log levels: error, warn, info, debug
- Centralized log aggregation
- Error tracking and alerting

### Monitoring
- Health check endpoints for all services
- Performance metrics collection
- Database query monitoring
- WebSocket connection tracking
- Resource usage monitoring

## Development Workflow

### Code Organization
- Feature-based folder structure
- Separation of concerns
- Dependency injection
- Type safety with TypeScript
- Comprehensive error handling

### Testing Strategy
- Unit tests for business logic
- Integration tests for API endpoints
- E2E tests for critical user flows
- Load testing for performance
- Security testing for vulnerabilities

### CI/CD Pipeline
- Automated testing on pull requests
- Code quality checks with ESLint
- Automated builds and deployments
- Rollback mechanisms for failures
- Feature flags for gradual rollouts

## Future Enhancements

### Advanced Features
- Voice/Video calling with WebRTC
- Screen sharing capabilities
- Group video calls with SFU
- End-to-end encryption implementation
- Custom binary protocol for efficiency

### Performance
- Message compression
- Binary protocol implementation
- P2P communication fallback
- Edge computing integration
- Database sharding for scale

### Security
- Zero-knowledge architecture
- Advanced content moderation
- Spam detection with ML
- DDoS protection
- Security audit compliance

This architecture provides a solid foundation for a production-grade messenger system with room for growth and enhancement as requirements evolve.
