# Deployment Guide

## Quick Start with Docker

### Prerequisites
- Docker and Docker Compose
- Git

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd ShaytanGram
```

2. **Configure environment variables**
```bash
# Copy environment files
cp .env.example .env
cp server/.env.example server/.env
cp client/.env.example client/.env
cp realtime/.env.example realtime/.env
cp ai-service/.env.example ai-service/.env

# Edit the files with your configuration
```

3. **Start the application**
```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop the application
docker-compose down
```

4. **Access the application**
- Web Client: http://localhost:3000
- API Server: http://localhost:3000/api
- WebSocket Server: ws://localhost:3001
- AI Service: http://localhost:3002

## Manual Deployment

### Database Setup

1. **Install PostgreSQL**
```bash
# Ubuntu/Debian
sudo apt update
sudo apt install postgresql postgresql-contrib

# macOS (with Homebrew)
brew install postgresql
brew services start postgresql

# Windows
# Download and install PostgreSQL from official site
```

2. **Create database and user**
```bash
sudo -u postgres psql
CREATE DATABASE shaytangram;
CREATE USER shaytan WITH PASSWORD 'shaytan123';
GRANT ALL PRIVILEGES ON DATABASE shaytangram TO shaytan;
\q
```

3. **Install Redis**
```bash
# Ubuntu/Debian
sudo apt install redis-server

# macOS
brew install redis
brew services start redis

# Windows
# Download Redis for Windows or use WSL
```

### Backend Server

1. **Install dependencies**
```bash
cd server
npm install
```

2. **Run database migrations**
```bash
npm run migrate
```

3. **Start the server**
```bash
npm run dev
```

### Web Client

1. **Install dependencies**
```bash
cd client
npm install
```

2. **Start the development server**
```bash
npm start
```

### Real-time Service

1. **Install dependencies**
```bash
cd realtime
npm install
```

2. **Start the WebSocket server**
```bash
npm run dev
```

### AI Service

1. **Install dependencies**
```bash
cd ai-service
npm install
```

2. **Start the AI service**
```bash
npm run dev
```

### Mobile Application

1. **Install Flutter**
- Download Flutter SDK from https://flutter.dev/docs/get-started/install
- Add Flutter to your PATH
- Run `flutter doctor` to check dependencies

2. **Install dependencies**
```bash
cd mobile
flutter pub get
```

3. **Run the application**
```bash
# For Android
flutter run

# For iOS
flutter run -d ios
```

## Production Deployment

### Environment Variables

#### Server Environment
```bash
NODE_ENV=production
DATABASE_URL=postgresql://shaytan:password@localhost:5432/shaytangram
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-super-secret-jwt-key
JWT_REFRESH_SECRET=your-super-secret-refresh-key
```

#### Client Environment
```bash
REACT_APP_API_URL=https://your-domain.com
REACT_APP_WS_URL=wss://your-domain.com
```

#### Mobile Environment
```bash
API_BASE_URL=https://your-domain.com
WS_BASE_URL=wss://your-domain.com
```

### Building for Production

#### Backend Services
```bash
# Server
cd server
npm run build

# Realtime Service
cd ../realtime
npm run build

# AI Service
cd ../ai-service
npm run build
```

#### Web Client
```bash
cd client
npm run build
```

#### Mobile Application
```bash
cd mobile
# Android
flutter build apk --release

# iOS
flutter build ios --release
```

### Docker Production Build

1. **Build all services**
```bash
docker-compose -f docker-compose.prod.yml build
```

2. **Start production services**
```bash
docker-compose -f docker-compose.prod.yml up -d
```

### Nginx Configuration

Create `/etc/nginx/sites-available/shaytangram`:
```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /path/to/ssl/cert.pem;
    ssl_certificate_key /path/to/ssl/key.pem;

    # Web Client
    location / {
        root /var/www/shaytangram/client/build;
        try_files $uri $uri/ /index.html;
    }

    # API Server
    location /api/ {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # WebSocket
    location /socket.io/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### SSL Certificate Setup

#### Let's Encrypt (Recommended)
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

#### Self-signed Certificate (Development)
```bash
sudo openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout /etc/ssl/private/nginx-selfsigned.key \
  -out /etc/ssl/certs/nginx-selfsigned.crt
```

### Database Backup

#### Automated Backup Script
```bash
#!/bin/bash
# backup.sh
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/var/backups/shaytangram"
mkdir -p $BACKUP_DIR

# Database backup
pg_dump -h localhost -U shaytan shaytangram > $BACKUP_DIR/db_backup_$DATE.sql

# Compress backup
gzip $BACKUP_DIR/db_backup_$DATE.sql

# Keep only last 7 days
find $BACKUP_DIR -name "*.sql.gz" -mtime +7 -delete
```

#### Cron Job
```bash
# Add to crontab
0 2 * * * /path/to/backup.sh
```

### Monitoring

#### Health Checks
```bash
# API Server Health
curl -f http://localhost:3000/health || echo "API Server Down"

# Real-time Service Health
curl -f http://localhost:3001/health || echo "Realtime Service Down"

# AI Service Health
curl -f http://localhost:3002/api/health/status || echo "AI Service Down"
```

#### Log Monitoring
```bash
# View application logs
tail -f logs/combined.log

# View error logs
tail -f logs/error.log
```

### Scaling

#### Horizontal Scaling
```bash
# Scale API servers
docker-compose up -d --scale server=3

# Scale real-time servers
docker-compose up -d --scale realtime=2
```

#### Load Balancing
```nginx
upstream api_servers {
    server server_1:3000;
    server server_2:3000;
    server server_3:3000;
}

upstream realtime_servers {
    ip_hash; # Sticky sessions for WebSocket
    server realtime_1:3001;
    server realtime_2:3001;
}

server {
    # API requests
    location /api/ {
        proxy_pass http://api_servers;
    }

    # WebSocket connections
    location /socket.io/ {
        proxy_pass http://realtime_servers;
    }
}
```

## Troubleshooting

### Common Issues

#### Database Connection Failed
```bash
# Check PostgreSQL status
sudo systemctl status postgresql

# Check connection
psql -h localhost -U shaytan -d shaytangram
```

#### Redis Connection Failed
```bash
# Check Redis status
redis-cli ping

# Check Redis logs
sudo tail -f /var/log/redis/redis-server.log
```

#### WebSocket Connection Issues
```bash
# Check if WebSocket port is open
netstat -tlnp | grep :3001

# Check WebSocket server logs
docker logs realtime
```

#### Mobile Build Issues
```bash
# Clean Flutter cache
flutter clean
flutter pub get

# Check Flutter doctor
flutter doctor -v
```

### Performance Optimization

#### Database Optimization
```sql
-- Add indexes for better performance
CREATE INDEX CONCURRENTLY idx_messages_chat_id_created_at 
ON messages(chat_id, created_at DESC);

CREATE INDEX CONCURRENTLY idx_chat_participants_user_id 
ON chat_participants(user_id);
```

#### Redis Optimization
```bash
# Configure Redis memory
echo "maxmemory 256mb" >> /etc/redis/redis.conf
echo "maxmemory-policy allkeys-lru" >> /etc/redis/redis.conf
```

#### Nginx Optimization
```nginx
# Enable gzip compression
gzip on;
gzip_vary on;
gzip_min_length 1024;
gzip_types text/plain text/css application/json application/javascript;

# Enable caching
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

This deployment guide provides comprehensive instructions for deploying ShaytanGram in various environments, from local development to production scaling.
