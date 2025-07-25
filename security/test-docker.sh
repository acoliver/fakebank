#!/bin/bash

echo "🐳 FakeBank Security Service Docker Test"
echo "========================================"

# Build the Docker image
echo -e "\n📦 Building Docker image..."
docker build -t fakebank-security .

# Check if build was successful
if [ $? -ne 0 ]; then
    echo "❌ Docker build failed"
    exit 1
fi

# Show image size
echo -e "\n📏 Docker image size:"
docker images fakebank-security --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}"

# Run the container
echo -e "\n🚀 Starting container with resource limits..."
docker run -d --name security-test \
    -p 3001:3001 \
    --memory=256m \
    --cpus=0.5 \
    -e JWT_SECRET=test-secret-key-for-docker-testing-only \
    -e NODE_ENV=development \
    fakebank-security

# Wait for container to start
echo -e "\n⏳ Waiting for container to start..."
sleep 5

# Check container status
echo -e "\n📊 Container resource usage:"
docker stats security-test --no-stream

# Test health endpoint
echo -e "\n🏥 Testing health endpoint:"
curl -s http://localhost:3001/api/v1/health | jq .

# Test login with seed user
echo -e "\n🔐 Testing login with admin user:"
TOKEN=$(curl -s -X POST http://localhost:3001/api/v1/auth/login \
    -H "Content-Type: application/json" \
    -d '{"username": "admin", "password": "Admin123!"}' | jq -r .token)

if [ "$TOKEN" != "null" ] && [ -n "$TOKEN" ]; then
    echo "✅ Login successful! Token received"
    
    # Test token verification
    echo -e "\n🔍 Testing token verification:"
    curl -s -X POST http://localhost:3001/api/v1/auth/verify \
        -H "Content-Type: application/json" \
        -d "{\"token\": \"$TOKEN\"}" | jq .
    
    # Test authenticated endpoint
    echo -e "\n👥 Testing authenticated endpoint (list users):"
    curl -s -X GET http://localhost:3001/api/v1/users \
        -H "Authorization: Bearer $TOKEN" | jq .
else
    echo "❌ Login failed"
fi

# Check Swagger UI
echo -e "\n📚 Swagger UI available at: http://localhost:3001/api-docs"

# Container logs
echo -e "\n📜 Container logs (last 10 lines):"
docker logs security-test --tail 10

# Cleanup prompt
echo -e "\n🧹 To clean up, run:"
echo "docker stop security-test && docker rm security-test"