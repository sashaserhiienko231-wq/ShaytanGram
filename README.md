# ShaytanGram

Production-grade messenger with end-to-end encryption, real-time communication, and AI capabilities.

## Features

- **Secure Messaging**: End-to-end encryption with X3DH + AES-GCM
- **Real-time Communication**: WebSocket-based instant messaging
- **Multi-platform**: Web, Desktop, and Mobile (Flutter)
- **Voice/Video Calls**: WebRTC-based 1-to-1 and group calls
- **AI Integration**: Smart replies and AI assistant
- **Scalable Architecture**: Microservices with Kubernetes support
- **Modern UI**: React with TailwindCSS and shadcn/ui

## Quick Start

```bash
# Clone and install dependencies
git clone <repository-url>
cd ShaytanGram
npm install

# Start with Docker (recommended)
npm run docker:up

# Or start services individually
npm run dev:server  # Backend API
npm run dev:client  # Web client
npm run dev:mobile  # Mobile app (Flutter)
```

## Architecture

```
ShaytanGram/
.server/          # Backend API (Node.js + Express)
.client/          # Web client (React + TypeScript)
.mobile/          # Mobile app (Flutter)
.ai-service/      # AI microservice
.realtime/        # WebSocket server
.infra/           # Docker, K8s configs
.docs/            # Documentation
```

## Development

### Prerequisites
- Node.js 18+
- Docker & Docker Compose
- Flutter SDK (for mobile development)
- PostgreSQL 14+
- Redis 6+

### Environment Setup
```bash
# Copy environment files
cp .env.example .env
cp server/.env.example server/.env
cp client/.env.example client/.env

# Start databases
docker-compose up -d postgres redis

# Install dependencies
npm install
cd server && npm install
cd ../client && npm install
```

### Running Tests
```bash
npm test                    # Run all tests
npm run test:server         # Backend tests
npm run test:client         # Frontend tests
```

### Building for Production
```bash
npm run build:server        # Build backend
npm run build:client        # Build web client
npm run build:mobile        # Build mobile APK
```

## Security

- End-to-end encryption for all messages
- X3DH key exchange protocol
- AES-GCM encryption
- Rate limiting and anti-spam
- JWT with refresh tokens
- Zero-knowledge architecture (server cannot read messages)

## Deployment

### Docker (Development)
```bash
npm run docker:up
```

### Kubernetes (Production)
```bash
kubectl apply -f infra/k8s/
```

## API Documentation

API documentation available at: `http://localhost:3000/api/docs`

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - see LICENSE file for details
