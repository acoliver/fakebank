# Build stage
FROM node:20-alpine AS builder

# Install build dependencies
RUN apk add --no-cache python3 make g++

WORKDIR /app

# Copy package files for better layer caching
COPY package*.json ./
COPY tsconfig.json ./
COPY tsconfig.build.json ./
COPY fakebank-security-client-1.0.0.tgz ./

# Install all dependencies (including devDependencies for building)
RUN npm ci --no-audit --no-fund

# Copy source code and other necessary files
COPY src/ ./src/
# COPY vitest.config.ts ./ # Not needed for production build

# Build the application
RUN npm run build

# Install only production dependencies in a clean directory
RUN mkdir -p /app/prod && \
    cp package*.json /app/prod/ && \
    cd /app/prod && \
    npm ci --omit=dev --no-audit --no-fund

# Production stage
FROM node:20-alpine AS production

# Install runtime dependencies
RUN apk add --no-cache \
    dumb-init \
    curl \
    && rm -rf /var/cache/apk/*

WORKDIR /app

# Create non-root user with specific UID/GID for consistency
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 -G nodejs

# Copy package files first for better caching
COPY --chown=nodejs:nodejs package*.json ./

# Copy node_modules from builder (production only)
COPY --from=builder --chown=nodejs:nodejs /app/prod/node_modules ./node_modules

# Copy built application from builder stage
COPY --from=builder --chown=nodejs:nodejs /app/dist ./dist

# Copy tsconfig.json for path resolution
COPY --chown=nodejs:nodejs tsconfig.json ./
COPY --chown=nodejs:nodejs register-paths.js ./

# Create necessary directories with proper permissions
RUN mkdir -p /app/data /app/logs && \
    chown -R nodejs:nodejs /app/data /app/logs

# Switch to non-root user
USER nodejs

# Expose port (informational)
EXPOSE 3002

# Set default environment variables
ENV NODE_ENV=production \
    PORT=3002 \
    LOG_LEVEL=info \
    DATABASE_PATH=/app/data/accounts.db

# Health check configuration
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD curl -f http://localhost:3002/api/v1/health || exit 1

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]

# Start the application
CMD ["node", "-r", "./register-paths.js", "dist/index.js"]