# Accounts Microservice Deployment Guide

This guide covers deployment strategies, configurations, and best practices for deploying the FakeBank Accounts Microservice in production environments.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Deployment Options](#deployment-options)
- [Docker Deployment](#docker-deployment)
- [Kubernetes Deployment](#kubernetes-deployment)
- [Cloud Platform Deployments](#cloud-platform-deployments)
- [Environment Configuration](#environment-configuration)
- [Database Considerations](#database-considerations)
- [Health Monitoring](#health-monitoring)
- [Scaling Strategies](#scaling-strategies)
- [Security Hardening](#security-hardening)
- [Backup and Recovery](#backup-and-recovery)
- [Troubleshooting](#troubleshooting)

## Prerequisites

### System Requirements

- **CPU**: 2+ cores recommended
- **Memory**: 512MB minimum, 1GB recommended
- **Storage**: 10GB for application and logs
- **Network**: Low latency connection to dependent services

### Software Requirements

- Docker 20.10+ or container runtime
- Docker Compose 2.0+ (for Docker deployment)
- Kubernetes 1.24+ (for K8s deployment)
- Node.js 20.x (for native deployment)

### Dependent Services

Ensure these services are accessible:
- Security Microservice (authentication)
- Consumer Microservice (consumer data)
- Network connectivity between services

## Deployment Options

### 1. Docker Standalone

Best for: Development, testing, small deployments

```bash
docker run -d \
  --name fakebank-accounts \
  -p 3002:3002 \
  -v accounts-data:/app/data \
  -e NODE_ENV=production \
  -e CONSUMER_SERVICE_URL=http://consumer:3001 \
  -e SECURITY_SERVICE_URL=http://security:3000 \
  fakebank/accounts:latest
```

### 2. Docker Compose

Best for: Multi-service deployments, staging environments

```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### 3. Kubernetes

Best for: Production, high availability, auto-scaling

```bash
kubectl apply -f k8s/
```

### 4. Cloud Platforms

- AWS ECS/Fargate
- Google Cloud Run
- Azure Container Instances

## Docker Deployment

### Building the Image

```bash
# Production build
docker build -t fakebank/accounts:latest -f Dockerfile.production .

# Multi-platform build
docker buildx build \
  --platform linux/amd64,linux/arm64 \
  -t fakebank/accounts:latest \
  --push .
```

### Docker Compose Configuration

#### docker-compose.yml
```yaml
version: '3.8'

services:
  accounts:
    image: fakebank/accounts:latest
    container_name: fakebank-accounts
    ports:
      - "3002:3002"
    environment:
      NODE_ENV: production
      DATABASE_PATH: /app/data/accounts.db
      CONSUMER_SERVICE_URL: http://consumer:3001
      SECURITY_SERVICE_URL: http://security:3000
    volumes:
      - accounts-data:/app/data
    networks:
      - fakebank-network
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3002/api/v1/health"]
      interval: 30s
      timeout: 10s
      retries: 3
    restart: unless-stopped

volumes:
  accounts-data:

networks:
  fakebank-network:
    external: true
```

#### docker-compose.prod.yml
```yaml
version: '3.8'

services:
  accounts:
    deploy:
      replicas: 2
      resources:
        limits:
          cpus: '1.0'
          memory: 512M
        reservations:
          cpus: '0.5'
          memory: 256M
      update_config:
        parallelism: 1
        delay: 10s
        failure_action: rollback
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "5"
        compress: "true"
```

### Running with Docker Compose

```bash
# Start services
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# Scale service
docker-compose up -d --scale accounts=3

# View logs
docker-compose logs -f accounts

# Stop services
docker-compose down
```

## Kubernetes Deployment

### Deployment Manifest

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: accounts-service
  namespace: fakebank
spec:
  replicas: 3
  selector:
    matchLabels:
      app: accounts
  template:
    metadata:
      labels:
        app: accounts
    spec:
      containers:
      - name: accounts
        image: fakebank/accounts:latest
        ports:
        - containerPort: 3002
        env:
        - name: NODE_ENV
          value: "production"
        - name: DATABASE_PATH
          value: "/app/data/accounts.db"
        - name: CONSUMER_SERVICE_URL
          value: "http://consumer-service:3001"
        - name: SECURITY_SERVICE_URL
          value: "http://security-service:3000"
        volumeMounts:
        - name: data
          mountPath: /app/data
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "1000m"
        livenessProbe:
          httpGet:
            path: /api/v1/health
            port: 3002
          initialDelaySeconds: 30
          periodSeconds: 30
        readinessProbe:
          httpGet:
            path: /api/v1/health
            port: 3002
          initialDelaySeconds: 10
          periodSeconds: 5
      volumes:
      - name: data
        persistentVolumeClaim:
          claimName: accounts-pvc
```

### Service Manifest

```yaml
apiVersion: v1
kind: Service
metadata:
  name: accounts-service
  namespace: fakebank
spec:
  selector:
    app: accounts
  ports:
  - port: 3002
    targetPort: 3002
  type: ClusterIP
```

### Horizontal Pod Autoscaler

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: accounts-hpa
  namespace: fakebank
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: accounts-service
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
```

### Applying Kubernetes Configs

```bash
# Create namespace
kubectl create namespace fakebank

# Apply configurations
kubectl apply -f k8s/

# Check deployment status
kubectl get pods -n fakebank
kubectl get svc -n fakebank

# View logs
kubectl logs -f deployment/accounts-service -n fakebank

# Scale manually
kubectl scale deployment accounts-service --replicas=5 -n fakebank
```

## Cloud Platform Deployments

### AWS ECS

#### Task Definition
```json
{
  "family": "fakebank-accounts",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "512",
  "memory": "1024",
  "containerDefinitions": [
    {
      "name": "accounts",
      "image": "fakebank/accounts:latest",
      "portMappings": [
        {
          "containerPort": 3002,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {"name": "NODE_ENV", "value": "production"},
        {"name": "DATABASE_PATH", "value": "/app/data/accounts.db"}
      ],
      "mountPoints": [
        {
          "sourceVolume": "accounts-data",
          "containerPath": "/app/data"
        }
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/fakebank-accounts",
          "awslogs-region": "us-east-1",
          "awslogs-stream-prefix": "ecs"
        }
      }
    }
  ]
}
```

### Google Cloud Run

```bash
# Deploy to Cloud Run
gcloud run deploy accounts-service \
  --image fakebank/accounts:latest \
  --platform managed \
  --region us-central1 \
  --memory 512Mi \
  --cpu 1 \
  --timeout 60 \
  --concurrency 100 \
  --port 3002 \
  --set-env-vars "NODE_ENV=production"
```

### Azure Container Instances

```bash
# Deploy to ACI
az container create \
  --resource-group fakebank-rg \
  --name accounts-service \
  --image fakebank/accounts:latest \
  --cpu 1 \
  --memory 1 \
  --port 3002 \
  --environment-variables \
    NODE_ENV=production \
    DATABASE_PATH=/app/data/accounts.db
```

## Environment Configuration

### Required Environment Variables

| Variable | Production Value | Description |
|----------|-----------------|-------------|
| NODE_ENV | production | Environment mode |
| PORT | 3002 | Service port |
| DATABASE_PATH | /app/data/accounts.db | Database location |
| CONSUMER_SERVICE_URL | http://consumer:3001 | Consumer service URL |
| SECURITY_SERVICE_URL | http://security:3000 | Security service URL |

### Optional Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| LOG_LEVEL | info | Logging verbosity |
| ENABLE_SWAGGER | false | Swagger UI in production |
| MAX_HISTORY_MONTHS | 24 | History retention |
| REQUEST_TIMEOUT | 30000 | Request timeout (ms) |
| MAX_RETRY_ATTEMPTS | 3 | Service retry attempts |

### Environment-Specific Configs

#### Production (.env.production)
```env
NODE_ENV=production
PORT=3002
LOG_LEVEL=info
DATABASE_PATH=/app/data/accounts.db
CONSUMER_SERVICE_URL=http://consumer-service:3001
SECURITY_SERVICE_URL=http://security-service:3000
ENABLE_SWAGGER=false
REQUEST_TIMEOUT=30000
MAX_RETRY_ATTEMPTS=3
RETRY_DELAY_MS=1000
```

#### Staging (.env.staging)
```env
NODE_ENV=staging
PORT=3002
LOG_LEVEL=debug
DATABASE_PATH=/app/data/accounts-staging.db
CONSUMER_SERVICE_URL=http://consumer-staging:3001
SECURITY_SERVICE_URL=http://security-staging:3000
ENABLE_SWAGGER=true
```

## Database Considerations

### SQLite to PostgreSQL Migration

For production scalability, consider migrating to PostgreSQL:

1. **Update TypeORM Configuration**:
   ```typescript
   {
     type: 'postgres',
     host: process.env.DB_HOST,
     port: parseInt(process.env.DB_PORT || '5432'),
     username: process.env.DB_USER,
     password: process.env.DB_PASSWORD,
     database: process.env.DB_NAME,
     ssl: process.env.DB_SSL === 'true',
     entities: [Account, AccountSnapshot],
     synchronize: false,
     migrations: ['dist/migrations/*.js']
   }
   ```

2. **Connection Pooling**:
   ```typescript
   {
     extra: {
       max: 20,  // Max pool size
       min: 5,   // Min pool size
       idleTimeoutMillis: 30000
     }
   }
   ```

### Database Backup Strategy

1. **SQLite Backup**:
   ```bash
   # Backup script
   #!/bin/bash
   BACKUP_DIR="/backups"
   DB_PATH="/app/data/accounts.db"
   TIMESTAMP=$(date +%Y%m%d_%H%M%S)
   
   sqlite3 $DB_PATH ".backup $BACKUP_DIR/accounts_$TIMESTAMP.db"
   ```

2. **PostgreSQL Backup**:
   ```bash
   pg_dump -h $DB_HOST -U $DB_USER -d $DB_NAME | gzip > backup_$TIMESTAMP.sql.gz
   ```

### Database Performance Tuning

1. **Indexes**:
   ```sql
   CREATE INDEX idx_accounts_consumer_id ON accounts(consumer_id);
   CREATE INDEX idx_accounts_number ON accounts(account_number);
   CREATE INDEX idx_snapshots_account_date ON account_snapshots(account_id, statement_date);
   ```

2. **Query Optimization**:
   - Use pagination for large result sets
   - Implement query result caching
   - Monitor slow queries

## Health Monitoring

### Health Check Endpoints

1. **Basic Health**: `/api/v1/health`
   ```json
   {
     "status": "ok",
     "timestamp": "2024-01-15T10:30:00.000Z"
   }
   ```

2. **Detailed Health**: `/api/v1/health/detailed`
   ```json
   {
     "status": "ok",
     "timestamp": "2024-01-15T10:30:00.000Z",
     "database": {
       "status": "connected",
       "latency": 5
     },
     "dependencies": {
       "consumer-service": {
         "status": "healthy",
         "latency": 23
       },
       "security-service": {
         "status": "healthy",
         "latency": 15
       }
     }
   }
   ```

### Monitoring Setup

#### Prometheus Metrics

```yaml
# prometheus.yml
scrape_configs:
  - job_name: 'accounts-service'
    static_configs:
      - targets: ['accounts:3002']
    metrics_path: '/metrics'
```

#### Grafana Dashboard

Key metrics to monitor:
- Request rate and latency
- Error rate by endpoint
- Database query performance
- Memory and CPU usage
- Account creation/update rates

### Logging Configuration

#### Production Logging

```typescript
{
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ 
      filename: 'error.log', 
      level: 'error',
      maxsize: 10485760, // 10MB
      maxFiles: 5
    }),
    new winston.transports.File({ 
      filename: 'combined.log',
      maxsize: 10485760, // 10MB
      maxFiles: 10
    })
  ]
}
```

#### Log Aggregation

Use centralized logging:
- ELK Stack (Elasticsearch, Logstash, Kibana)
- Splunk
- CloudWatch Logs (AWS)
- Stackdriver (GCP)

## Scaling Strategies

### Horizontal Scaling

1. **Stateless Design**:
   - No in-memory session storage
   - Database for all persistent state
   - Shared cache (Redis) for performance

2. **Load Balancing**:
   ```nginx
   upstream accounts_backend {
     least_conn;
     server accounts1:3002 weight=5;
     server accounts2:3002 weight=5;
     server accounts3:3002 weight=5;
   }
   ```

3. **Auto-scaling Rules**:
   - CPU > 70%: Scale up
   - CPU < 30%: Scale down
   - Response time > 500ms: Scale up
   - Queue depth > 100: Scale up

### Vertical Scaling

When to scale vertically:
- Database connection pool exhaustion
- Complex query processing
- Large batch operations

Recommended specs:
- Small: 1 CPU, 512MB RAM
- Medium: 2 CPU, 1GB RAM
- Large: 4 CPU, 2GB RAM

### Caching Strategy

1. **Redis Cache Layer**:
   ```typescript
   // Cache account data
   const cacheKey = `account:${accountId}`;
   const cached = await redis.get(cacheKey);
   if (cached) return JSON.parse(cached);
   
   const account = await accountService.getAccount(accountId);
   await redis.setex(cacheKey, 3600, JSON.stringify(account));
   ```

2. **Cache Invalidation**:
   - TTL-based expiration
   - Event-driven invalidation
   - Cache-aside pattern

## Security Hardening

### Container Security

1. **Non-root User**:
   ```dockerfile
   RUN adduser -D -u 1001 appuser
   USER appuser
   ```

2. **Read-only Filesystem**:
   ```yaml
   securityContext:
     readOnlyRootFilesystem: true
     runAsNonRoot: true
     runAsUser: 1001
   ```

3. **Security Scanning**:
   ```bash
   # Scan image for vulnerabilities
   trivy image fakebank/accounts:latest
   ```

### Network Security

1. **TLS Configuration**:
   ```typescript
   const httpsOptions = {
     key: fs.readFileSync('server.key'),
     cert: fs.readFileSync('server.cert'),
     ciphers: 'ECDHE-RSA-AES128-GCM-SHA256:...',
     honorCipherOrder: true
   };
   ```

2. **Network Policies**:
   ```yaml
   apiVersion: networking.k8s.io/v1
   kind: NetworkPolicy
   metadata:
     name: accounts-netpol
   spec:
     podSelector:
       matchLabels:
         app: accounts
     policyTypes:
     - Ingress
     - Egress
     ingress:
     - from:
       - podSelector:
           matchLabels:
             app: api-gateway
     egress:
     - to:
       - podSelector:
           matchLabels:
             app: consumer
     - to:
       - podSelector:
           matchLabels:
             app: security
   ```

### Secrets Management

1. **Kubernetes Secrets**:
   ```yaml
   apiVersion: v1
   kind: Secret
   metadata:
     name: accounts-secrets
   type: Opaque
   data:
     db-password: <base64-encoded>
     jwt-secret: <base64-encoded>
   ```

2. **Environment Injection**:
   ```yaml
   env:
   - name: DB_PASSWORD
     valueFrom:
       secretKeyRef:
         name: accounts-secrets
         key: db-password
   ```

## Backup and Recovery

### Backup Procedures

1. **Automated Backups**:
   ```bash
   # Cron job for daily backups
   0 2 * * * /scripts/backup-accounts.sh
   ```

2. **Backup Verification**:
   ```bash
   # Test restore procedure
   sqlite3 test.db ".restore backup.db"
   sqlite3 test.db "SELECT COUNT(*) FROM accounts;"
   ```

### Disaster Recovery

1. **RTO/RPO Targets**:
   - RTO (Recovery Time Objective): 1 hour
   - RPO (Recovery Point Objective): 24 hours

2. **Recovery Procedures**:
   ```bash
   # 1. Deploy new instance
   kubectl apply -f k8s/deployment.yaml
   
   # 2. Restore database
   kubectl cp backup.db accounts-pod:/app/data/accounts.db
   
   # 3. Verify service health
   curl http://accounts-service/api/v1/health
   ```

### Data Retention

- Active accounts: Indefinite
- Closed accounts: 7 years
- Transaction history: 24 months
- Audit logs: 12 months

## Troubleshooting

### Common Issues

1. **Service Won't Start**:
   ```bash
   # Check logs
   docker logs fakebank-accounts
   kubectl logs deployment/accounts-service
   
   # Common causes:
   # - Missing environment variables
   # - Database connection issues
   # - Port already in use
   ```

2. **Database Lock Errors**:
   ```bash
   # SQLite specific
   # Check for stale locks
   lsof | grep accounts.db
   
   # Remove lock file if stale
   rm /app/data/accounts.db-wal
   rm /app/data/accounts.db-shm
   ```

3. **Memory Issues**:
   ```bash
   # Check memory usage
   docker stats fakebank-accounts
   kubectl top pod accounts-pod
   
   # Increase memory limit
   docker update --memory 1g fakebank-accounts
   ```

### Debug Mode

Enable debug logging:
```bash
# Docker
docker run -e LOG_LEVEL=debug fakebank/accounts:latest

# Kubernetes
kubectl set env deployment/accounts-service LOG_LEVEL=debug
```

### Performance Profiling

1. **Enable Profiling**:
   ```typescript
   if (process.env.ENABLE_PROFILING === 'true') {
     const profiler = require('v8-profiler-next');
     profiler.startProfiling('accounts-service');
   }
   ```

2. **Analyze Results**:
   - CPU profiles
   - Memory snapshots
   - Event loop lag

### Emergency Procedures

1. **Circuit Breaker**:
   ```typescript
   const circuitBreaker = new CircuitBreaker(externalService, {
     timeout: 3000,
     errorThresholdPercentage: 50,
     resetTimeout: 30000
   });
   ```

2. **Graceful Degradation**:
   - Serve cached data
   - Disable non-critical features
   - Return partial results

## Deployment Checklist

### Pre-deployment

- [ ] All tests passing
- [ ] Security scan completed
- [ ] Performance benchmarks met
- [ ] Documentation updated
- [ ] Database migrations tested
- [ ] Rollback plan prepared

### Deployment

- [ ] Deploy to staging first
- [ ] Run smoke tests
- [ ] Monitor error rates
- [ ] Check performance metrics
- [ ] Verify integrations

### Post-deployment

- [ ] Monitor for 24 hours
- [ ] Review logs for errors
- [ ] Check business metrics
- [ ] Update status page
- [ ] Document lessons learned

## Support

For deployment support:
- Documentation: https://github.com/fakebank/accounts/wiki
- Issues: https://github.com/fakebank/accounts/issues
- Email: devops@fakebank.com
- Slack: #accounts-deployment