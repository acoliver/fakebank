# FakeBank Customer Service Portal - Deployment Guide

## Prerequisites

- Docker 20.10+
- Docker Compose 2.0+
- Node.js 20+ (for local development)
- 2GB RAM minimum
- 10GB disk space

## Environment Variables

Create a `.env` file with the following variables:

```bash
# Service URLs
SECURITY_SERVICE_URL=http://security:3001
ACCOUNTS_SERVICE_URL=http://accounts:3002  
CONSUMER_SERVICE_URL=http://consumer:3000
CREDITRATING_SERVICE_URL=http://creditrating:3003
RISK_ASSESSMENT_SERVICE_URL=http://riskassessment:3009

# Application Settings
NODE_ENV=production
PORT=3000

# Security
JWT_SECRET=your-secret-key
SESSION_SECRET=your-session-secret

# Database
DATABASE_PATH=/app/data/audit.db
```

## Docker Deployment

### 1. Build the Image

```bash
docker build -f docker/Dockerfile -t fakebankweb:latest .
```

### 2. Run Standalone

```bash
docker run -d \
  --name fakebankweb \
  -p 3004:3000 \
  -v $(pwd)/data:/app/data \
  --env-file .env \
  fakebankweb:latest
```

### 3. Run with Docker Compose

The application is designed to run alongside other FakeBank services:

```yaml
# docker-compose.yml
version: '3.8'

services:
  security:
    image: fakebank/security:latest
    ports:
      - "3001:3001"
    
  accounts:
    image: fakebank/accounts:latest
    ports:
      - "3002:3002"
    
  consumer:
    image: fakebank/consumer:latest
    ports:
      - "3000:3000"
    
  creditrating:
    image: fakebank/creditrating:latest
    ports:
      - "3003:3003"
    
  riskassessment:
    image: fakebank/riskassessment:latest
    ports:
      - "3009:3009"
    
  fakebankweb:
    image: fakebankweb:latest
    ports:
      - "3004:3000"
    environment:
      - SECURITY_SERVICE_URL=http://security:3001
      - ACCOUNTS_SERVICE_URL=http://accounts:3002
      - CONSUMER_SERVICE_URL=http://consumer:3000
      - CREDITRATING_SERVICE_URL=http://creditrating:3003
      - RISK_ASSESSMENT_SERVICE_URL=http://riskassessment:3009
    volumes:
      - ./data:/app/data
    depends_on:
      - security
      - accounts
      - consumer
      - creditrating
      - riskassessment
```

Run all services:

```bash
docker-compose up -d
```

## Production Deployment

### 1. SSL/TLS Configuration

For production, use a reverse proxy (nginx/traefik) with SSL:

```nginx
server {
    listen 443 ssl http2;
    server_name portal.fakebank.com;
    
    ssl_certificate /etc/ssl/certs/fakebank.crt;
    ssl_certificate_key /etc/ssl/private/fakebank.key;
    
    location / {
        proxy_pass http://fakebankweb:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 2. Health Checks

Configure Docker health checks:

```dockerfile
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api/health', (r) => process.exit(r.statusCode === 200 ? 0 : 1))"
```

### 3. Monitoring

Monitor the application using the health endpoint:

```bash
curl http://localhost:3004/api/health
```

Expected response:
```json
{
  "status": "healthy",
  "service": "fakebankweb",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### 4. Logging

View application logs:

```bash
docker logs -f fakebankweb
```

Logs are written to:
- Console output (stdout/stderr)
- `/app/logs/` directory (if configured)

### 5. Backup

Backup the audit database:

```bash
docker exec fakebankweb sqlite3 /app/data/audit.db ".backup /app/data/audit_backup.db"
docker cp fakebankweb:/app/data/audit_backup.db ./backups/
```

## Scaling

### Horizontal Scaling

The application is stateless (except for audit logs) and can be scaled horizontally:

```bash
docker-compose up -d --scale fakebankweb=3
```

Use a load balancer to distribute traffic.

### Database Considerations

For production with multiple instances:
1. Use a shared database (PostgreSQL/MySQL) instead of SQLite
2. Configure session storage in Redis
3. Use centralized logging

## Troubleshooting

### Container Won't Start

Check logs:
```bash
docker logs fakebankweb
```

Common issues:
- Port already in use
- Missing environment variables
- Cannot connect to backend services

### Authentication Issues

1. Verify security service is running:
```bash
curl http://localhost:3001/health
```

2. Check JWT configuration
3. Clear browser cookies/localStorage

### Performance Issues

1. Check resource usage:
```bash
docker stats fakebankweb
```

2. Increase container resources:
```bash
docker run -d --name fakebankweb \
  --memory="1g" \
  --cpus="1.0" \
  fakebankweb:latest
```

## Security Considerations

1. **Never expose backend services directly** - Only the portal should be publicly accessible
2. **Use strong secrets** - Generate secure JWT and session secrets
3. **Enable HTTPS** - Always use SSL/TLS in production
4. **Regular updates** - Keep dependencies and base images updated
5. **Audit logs** - Regularly review and backup audit logs
6. **Network isolation** - Use Docker networks to isolate services

## Maintenance

### Update Application

```bash
# Pull latest image
docker pull fakebankweb:latest

# Stop current container
docker stop fakebankweb

# Remove old container
docker rm fakebankweb

# Start new container
docker run -d --name fakebankweb ... fakebankweb:latest
```

### Database Maintenance

```bash
# Vacuum SQLite database
docker exec fakebankweb sqlite3 /app/data/audit.db "VACUUM;"

# Check database integrity
docker exec fakebankweb sqlite3 /app/data/audit.db "PRAGMA integrity_check;"
```

## Support

For issues:
1. Check application logs
2. Verify all services are running
3. Check network connectivity between services
4. Review environment variables
5. Consult API documentation