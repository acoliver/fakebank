# FakeBank Deployment Guide

Instructions for deploying the FakeBank microservices demonstration system.

⚠️ **CRITICAL WARNING: This system is for demonstration and data lineage testing ONLY. It contains hardcoded credentials, simplified security, and known vulnerabilities. NEVER deploy to production or expose to the internet.**

## Table of Contents

1. [Deployment Overview](#deployment-overview)
2. [Prerequisites](#prerequisites)
3. [Local Development Deployment](#local-development-deployment)
4. [Docker Deployment](#docker-deployment)
5. [Docker Compose Deployment](#docker-compose-deployment)
6. [Environment Configuration](#environment-configuration)
7. [Service Dependencies](#service-dependencies)
8. [Health Monitoring](#health-monitoring)
9. [Data Persistence](#data-persistence)
10. [Troubleshooting](#troubleshooting)

## Deployment Overview

FakeBank can be deployed in several ways:
- **Local Development**: Direct Node.js execution
- **Docker Individual**: Each service in its own container
- **Docker Compose**: Full system orchestration
- **Kubernetes**: Not recommended (demo only)

### ⚠️ Security Warnings

This system includes:
- Hardcoded demo credentials
- Unencrypted data transmission
- Permissive CORS policies
- No rate limiting on some endpoints
- SQLite databases (not for concurrent access)
- No backup mechanisms
- No SSL/TLS configuration

## Prerequisites

### For Local Development
- Node.js 20.x or higher
- npm 9.x or higher
- 4GB RAM minimum
- 2GB disk space

### For Docker Deployment
- Docker 20.10 or higher
- Docker Compose 2.x
- 8GB RAM minimum
- 5GB disk space

### Network Requirements
- Ports 3000-3004, 3009 available
- No firewall blocking inter-service communication
- Services must resolve each other by hostname

## Local Development Deployment

### Step 1: Install Dependencies

```bash
# Clone repository
git clone https://github.com/fakebank/fakebank.git
cd fakebank

# Install all service dependencies
for service in security consumer accounts creditrating riskassessment fakebankweb; do
  echo "Installing $service dependencies..."
  cd $service
  npm install
  cd ..
done
```

### Step 2: Configure Environment

```bash
# Copy environment files
for service in security consumer accounts creditrating riskassessment fakebankweb; do
  cd $service
  cp .env.example .env
  cd ..
done

# Edit .env files as needed
# Ensure JWT_SECRET is the same across all services
```

### Step 3: Start Services (Order Matters!)

```bash
# Terminal 1: Security Service (required first)
cd security
npm run build
npm start

# Terminal 2: Consumer Service
cd consumer
npm run build
npm start

# Terminal 3: Credit Rating Service
cd creditrating
npm run build
npm start

# Terminal 4: Accounts Service
cd accounts
npm run build
npm start

# Terminal 5: Risk Assessment Service
cd riskassessment
npm run build
npm start

# Terminal 6: Web Portal
cd fakebankweb
npm run build
npm start
```

### Step 4: Verify Deployment

```bash
# Check all services are healthy
curl http://localhost:3001/health  # Security
curl http://localhost:3000/health  # Consumer
curl http://localhost:3002/health  # Accounts
curl http://localhost:3003/health  # Credit Rating
curl http://localhost:3009/health  # Risk Assessment
curl http://localhost:3004/health  # Web Portal
```

## Docker Deployment

### Building Images

```bash
# Build all images
for service in security consumer accounts creditrating riskassessment fakebankweb; do
  echo "Building $service..."
  cd $service
  docker build -t fakebank/$service:latest .
  cd ..
done
```

### Running Individual Containers

```bash
# Create network
docker network create fakebank-network

# Run Security Service
docker run -d \
  --name security \
  --network fakebank-network \
  -p 3001:3001 \
  -e JWT_SECRET=your-secret-key-at-least-32-characters \
  -v $(pwd)/data/security:/app/data \
  fakebank/security:latest

# Run Consumer Service
docker run -d \
  --name consumer \
  --network fakebank-network \
  -p 3000:3000 \
  -e SECURITY_SERVICE_URL=http://security:3001 \
  -v $(pwd)/data/consumer:/app/data \
  fakebank/consumer:latest

# Continue for other services...
```

## Docker Compose Deployment

### Step 1: Create docker-compose.yml

```yaml
version: '3.8'

services:
  security:
    build: ./security
    image: fakebank/security:latest
    container_name: fakebank-security
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=production
      - JWT_SECRET=${JWT_SECRET}
      - DATABASE_PATH=/app/data/security.db
    volumes:
      - ./data/security:/app/data
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3001/health"]
      interval: 30s
      timeout: 10s
      retries: 3
    networks:
      - fakebank-network

  consumer:
    build: ./consumer
    image: fakebank/consumer:latest
    container_name: fakebank-consumer
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - SECURITY_SERVICE_URL=http://security:3001
      - DATABASE_PATH=/app/data/consumer.db
    volumes:
      - ./data/consumer:/app/data
    depends_on:
      security:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/api/v1/health"]
      interval: 30s
      timeout: 10s
      retries: 3
    networks:
      - fakebank-network

  accounts:
    build: ./accounts
    image: fakebank/accounts:latest
    container_name: fakebank-accounts
    ports:
      - "3002:3002"
    environment:
      - NODE_ENV=production
      - SECURITY_SERVICE_URL=http://security:3001
      - CONSUMER_SERVICE_URL=http://consumer:3000
      - DATABASE_PATH=/app/data/accounts.db
    volumes:
      - ./data/accounts:/app/data
    depends_on:
      security:
        condition: service_healthy
      consumer:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3002/api/v1/health"]
      interval: 30s
      timeout: 10s
      retries: 3
    networks:
      - fakebank-network

  creditrating:
    build: ./creditrating
    image: fakebank/creditrating:latest
    container_name: fakebank-creditrating
    ports:
      - "3003:3003"
    environment:
      - NODE_ENV=production
      - SECURITY_SERVICE_URL=http://security:3001
      - DATABASE_PATH=/app/data/creditrating.db
    volumes:
      - ./data/creditrating:/app/data
    depends_on:
      security:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3003/api/v1/health"]
      interval: 30s
      timeout: 10s
      retries: 3
    networks:
      - fakebank-network

  riskassessment:
    build: ./riskassessment
    image: fakebank/riskassessment:latest
    container_name: fakebank-riskassessment
    ports:
      - "3009:3009"
    environment:
      - NODE_ENV=production
      - SECURITY_SERVICE_URL=http://security:3001
      - CREDITRATING_SERVICE_URL=http://creditrating:3003
      - DATABASE_URL=sqlite:///app/data/riskassessment.db
    volumes:
      - ./data/riskassessment:/app/data
    depends_on:
      security:
        condition: service_healthy
      creditrating:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3009/health"]
      interval: 30s
      timeout: 10s
      retries: 3
    networks:
      - fakebank-network

  web:
    build: ./fakebankweb
    image: fakebank/web:latest
    container_name: fakebank-web
    ports:
      - "3004:3000"
    environment:
      - NODE_ENV=production
      - NEXT_PUBLIC_API_URL=http://localhost:3004
      - SECURITY_SERVICE_URL=http://security:3001
      - ACCOUNTS_SERVICE_URL=http://accounts:3002
      - CONSUMER_SERVICE_URL=http://consumer:3000
      - CREDITRATING_SERVICE_URL=http://creditrating:3003
      - RISK_ASSESSMENT_SERVICE_URL=http://riskassessment:3009
    depends_on:
      - security
      - consumer
      - accounts
      - creditrating
      - riskassessment
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
    networks:
      - fakebank-network

networks:
  fakebank-network:
    driver: bridge

volumes:
  security-data:
  consumer-data:
  accounts-data:
  creditrating-data:
  riskassessment-data:
```

### Step 2: Create .env File

```bash
# .env file in project root
JWT_SECRET=your-secret-key-must-be-at-least-32-characters-long
NODE_ENV=production
LOG_LEVEL=info
```

### Step 3: Deploy with Docker Compose

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop all services
docker-compose down

# Stop and remove volumes (data loss!)
docker-compose down -v
```

## Environment Configuration

### Common Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| NODE_ENV | Environment mode | development | Yes |
| PORT | Service port | Service-specific | Yes |
| LOG_LEVEL | Logging level | info | No |
| JWT_SECRET | JWT signing secret | - | Yes |
| DATABASE_PATH | SQLite database path | ./data/[service].db | Yes |

### Service-Specific Variables

#### Security Service
```env
JWT_SECRET=minimum-32-character-secret-key
JWT_EXPIRES_IN=1h
BCRYPT_ROUNDS=10
RATE_LIMIT_MAX_REQUESTS=5
```

#### Consumer Service
```env
SECURITY_SERVICE_URL=http://localhost:3001
MAX_RECORDS_PER_QUERY=100
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX=100
```

#### Accounts Service
```env
CONSUMER_SERVICE_URL=http://localhost:3000
SECURITY_SERVICE_URL=http://localhost:3001
MAX_HISTORY_MONTHS=24
STATEMENT_DAY=15
```

#### Credit Rating Service
```env
SECURITY_SERVICE_URL=http://localhost:3001
CORS_ORIGIN=*
DEFAULT_SEED_COUNT=500
```

#### Risk Assessment Service
```env
SECURITY_SERVICE_URL=http://localhost:3001
CREDITRATING_SERVICE_URL=http://localhost:3003
CACHE_TTL_SECONDS=300
ASSESSMENT_VALIDITY_DAYS=90
```

#### Web Portal
```env
NEXT_PUBLIC_API_URL=http://localhost:3004
SECURITY_SERVICE_URL=http://localhost:3001
ACCOUNTS_SERVICE_URL=http://localhost:3002
CONSUMER_SERVICE_URL=http://localhost:3000
CREDITRATING_SERVICE_URL=http://localhost:3003
RISK_ASSESSMENT_SERVICE_URL=http://localhost:3009
```

## Service Dependencies

Services must be started in the correct order:

```mermaid
graph TD
    A[Security Service] --> B[Consumer Service]
    A --> C[Credit Rating Service]
    A --> D[Accounts Service]
    B --> D
    A --> E[Risk Assessment Service]
    C --> E
    A --> F[Web Portal]
    B --> F
    C --> F
    D --> F
    E --> F
```

## Health Monitoring

### Health Check Endpoints

All services expose health endpoints:

```bash
# Basic health check
GET /health

# Detailed health (authenticated)
GET /api/v1/health/detailed
```

### Monitoring Script

```bash
#!/bin/bash
# health-check-all.sh

services=("security:3001" "consumer:3000" "accounts:3002" "creditrating:3003" "riskassessment:3009" "web:3004")

for service in "${services[@]}"; do
  name="${service%%:*}"
  port="${service##*:}"
  
  response=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:$port/health)
  
  if [ $response -eq 200 ]; then
    echo "✅ $name is healthy"
  else
    echo "❌ $name is unhealthy (HTTP $response)"
  fi
done
```

## Data Persistence

### Database Locations

- Security: `./data/security/security.db`
- Consumer: `./data/consumer/consumer.db`
- Accounts: `./data/accounts/accounts.db`
- Credit Rating: `./data/creditrating/creditrating.db`
- Risk Assessment: `./data/riskassessment/riskassessment.db`
- Web Portal: `./data/web/audit.db`

### Backup Strategy (Manual)

```bash
#!/bin/bash
# backup-databases.sh

timestamp=$(date +%Y%m%d_%H%M%S)
backup_dir="backups/$timestamp"

mkdir -p $backup_dir

for service in security consumer accounts creditrating riskassessment web; do
  if [ -f "data/$service/$service.db" ]; then
    cp "data/$service/$service.db" "$backup_dir/$service.db"
    echo "Backed up $service database"
  fi
done

echo "Backup completed to $backup_dir"
```

### Data Seeding

```bash
# Seed credit rating data
cd creditrating
npm run seed

# Generate test accounts
cd accounts
npm run seed:dev
```

## Troubleshooting

### Common Issues

#### 1. Port Already in Use
```bash
# Find process using port
lsof -i :3001

# Kill process
kill -9 <PID>

# Or use different ports in .env
```

#### 2. Service Can't Connect to Dependencies
- Check service order (Security must start first)
- Verify network connectivity
- Check environment URLs
- Review service logs

#### 3. Database Locked
```bash
# Remove lock files
rm data/*/*.db-journal
rm data/*/*.db-wal
```

#### 4. Container Memory Issues
```yaml
# Add resource limits to docker-compose.yml
services:
  security:
    mem_limit: 512m
    cpus: '0.5'
```

#### 5. Permission Issues
```bash
# Fix data directory permissions
chmod -R 755 data/
chown -R $(whoami) data/
```

### Debug Commands

```bash
# View service logs
docker-compose logs -f [service-name]

# Enter container shell
docker exec -it fakebank-[service-name] /bin/sh

# Check container health
docker inspect fakebank-[service-name] | jq '.[0].State.Health'

# List running containers
docker ps

# Check network
docker network inspect fakebank-network
```

### Recovery Procedures

1. **Service Crash Recovery**:
```bash
# Restart individual service
docker-compose restart [service-name]

# Rebuild and restart
docker-compose up -d --build [service-name]
```

2. **Full System Reset**:
```bash
# Stop everything
docker-compose down

# Remove data (careful!)
rm -rf data/*

# Rebuild and start
docker-compose up -d --build
```

## Performance Considerations

⚠️ **Not optimized for performance**:
- SQLite databases (single writer limitation)
- No connection pooling
- No caching layer
- Synchronous operations
- No horizontal scaling

### Resource Requirements

| Service | Memory | CPU | Disk |
|---------|--------|-----|------|
| Security | 256MB | 0.25 | 100MB |
| Consumer | 256MB | 0.25 | 500MB |
| Accounts | 256MB | 0.25 | 1GB |
| Credit Rating | 512MB | 0.5 | 2GB |
| Risk Assessment | 256MB | 0.25 | 200MB |
| Web Portal | 512MB | 0.5 | 200MB |

## Security Reminders

🚨 **NEVER expose this system to the internet!**

This deployment:
- Uses hardcoded credentials
- Has no SSL/TLS encryption
- Includes demo data with PII
- Has permissive CORS settings
- Lacks proper authentication
- Has no audit logging
- Contains known vulnerabilities

---

This deployment guide is for demonstration purposes only. The system is designed for local testing and data lineage exploration, not for any form of production use.