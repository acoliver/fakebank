#!/bin/bash

# FakeBank Accounts Service Quick Start Script
echo "🚀 Starting FakeBank Accounts Service..."
echo ""

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Create necessary directories
mkdir -p data logs

# Set environment variables
export PORT=3002
export NODE_ENV=development
export LOG_LEVEL=info
export DATABASE_PATH=./data/accounts.db
export CONSUMER_SERVICE_URL=http://localhost:3000
export SECURITY_SERVICE_URL=http://localhost:3001
export ENABLE_SWAGGER=true

# Run with ts-node to handle path aliases
echo "🏃 Starting server on port 3002..."
echo ""
echo "📍 API Documentation: http://localhost:3002/api/docs"
echo "📍 Health Check: http://localhost:3002/api/v1/health"
echo ""
echo "Press Ctrl+C to stop"
echo ""

# Use ts-node with tsconfig-paths to run directly
npx ts-node -r tsconfig-paths/register src/index.ts