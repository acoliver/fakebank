# Docker Configuration for FakeBank Accounts Microservice

This document describes the Docker setup for the FakeBank Accounts Microservice, including development and production configurations.

## Overview

The Docker configuration uses a multi-stage build process optimized for:
- Small image size
- Fast build times with layer caching
- Security best practices
- Production-ready deployment

## Quick Start

### Development

```bash
# Start development environment
make dev

# Or manually:
docker-compose up -d
docker-compose logs -f
```

### Production

```bash
# Build and start production environment
make prod

# Or manually:
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

## Files

### Dockerfile

The main Dockerfile uses a multi-stage build:

1. **Builder Stage**: Compiles TypeScript and prepares production dependencies
2. **Production Stage**: Minimal Alpine image with only runtime dependencies

Key features:
- Non-root user (UID 1001)
- Health check built-in
- Signal handling with dumb-init
- Optimized layer caching

### Dockerfile.production

Enhanced production Dockerfile with:
- Security scanning stage
- Vulnerability auditing
- Minimal attack surface
- Additional hardening

### docker-compose.yml

Base configuration with:
- Resource limits (256-512MB RAM, 0.5-1.0 CPU)
- Health checks
- Volume mounts for SQLite
- Network configuration
- Security options

### docker-compose.override.yml

Development overrides:
- Source code mounting for hot reload
- Debug port exposure (9229)
- Increased resource limits
- Development environment variables

### docker-compose.prod.yml

Production-specific configuration:
- Replication settings
- Update policies
- Stricter resource limits
- Production logging

### .dockerignore

Excludes unnecessary files from the Docker build context to:
- Reduce build time
- Minimize image size
- Prevent sensitive data leakage

### .env.example

Template for environment variables including:
- Application settings
- Database configuration
- Service URLs
- Security settings

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| NODE_ENV | production | Environment mode |
| PORT | 3002 | Service port |
| LOG_LEVEL | info | Logging verbosity |
| DATABASE_PATH | /app/data/accounts.db | SQLite database location |
| CONSUMER_SERVICE_URL | http://consumer:3001 | Consumer service endpoint |
| SECURITY_SERVICE_URL | http://security:3000 | Security service endpoint |
| NODE_OPTIONS | --max-old-space-size=384 | Node.js runtime options |

## Resource Limits

### Development
- CPU: 1.0-2.0 cores
- Memory: 512MB-1GB

### Production
- CPU: 0.25-0.75 cores
- Memory: 256-384MB

## Volumes

- `accounts-data`: SQLite database storage
- `accounts-logs`: Application logs (optional)

## Security Features

1. **Non-root user**: Runs as user 1001
2. **Read-only filesystem**: Prevents runtime modifications
3. **No new privileges**: Prevents privilege escalation
4. **Security options**: Additional kernel-level protections
5. **Minimal base image**: Alpine Linux reduces attack surface

## Health Checks

The service includes health checks at:
- `/api/v1/health` - Basic health status
- `/api/v1/health/detailed` - Detailed health (requires auth)

Health check configuration:
- Interval: 30 seconds
- Timeout: 10 seconds
- Retries: 3
- Start period: 40 seconds

## Networking

The service connects to the `fakebank-network` external network for inter-service communication.

## Logging

Configured with JSON logging:
- Max size: 10MB per file
- Max files: 3-5 (rotation)
- Compression in production

## Build Optimization

1. **Layer caching**: Package files copied first
2. **Multi-stage builds**: Separate build and runtime
3. **Production pruning**: DevDependencies removed
4. **Build cache**: Reuses unchanged layers

## Common Commands

```bash
# View logs
make logs

# Open shell in container
make shell

# Run tests
make test

# Check health
make health

# Clean up
make clean

# Deep clean (including volumes)
make clean-all
```

## Troubleshooting

### Container won't start
1. Check logs: `docker-compose logs accounts`
2. Verify network exists: `docker network ls | grep fakebank`
3. Check resource limits: `docker stats`

### Database issues
1. Check volume permissions: `docker-compose exec accounts ls -la /app/data`
2. Verify database path in environment

### Health check failures
1. Check endpoint accessibility: `curl http://localhost:3002/api/v1/health`
2. Review application logs
3. Verify service dependencies are running

## Best Practices

1. Always use specific image tags in production
2. Regularly update base images for security patches
3. Monitor resource usage and adjust limits as needed
4. Use secrets management for sensitive data
5. Enable log aggregation in production
6. Implement proper backup strategies for volumes