#!/bin/bash

# Build script for credit-rating-client using tsup

echo "Building @fakebank/credit-rating-client..."

# Navigate to client directory
cd "$(dirname "$0")/../src/client" || exit 1

# Clean previous build
echo "Cleaning previous build..."
rm -rf dist/
rm -f *.js *.d.ts *.js.map *.d.ts.map
rm -f client/*.js client/*.d.ts client/*.js.map client/*.d.ts.map
rm -f types/*.js types/*.d.ts types/*.js.map types/*.d.ts.map
rm -f fakebank-credit-rating-client-*.tgz

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo "Installing client dependencies..."
    npm install
fi

# Build with tsup
echo "Building with tsup..."
npx tsup

# Package the client
echo "Packaging client..."
npm pack

echo "Build complete! Package created."