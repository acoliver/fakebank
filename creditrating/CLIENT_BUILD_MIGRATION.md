# Credit Rating Client - tsup Migration

## Overview

The credit-rating-client has been migrated from TypeScript compiler (tsc) to tsup for better ESM/CommonJS dual module support.

## Changes Made

### 1. Added tsup to devDependencies
- Updated main package.json to include tsup

### 2. Created tsup Configuration
- Added `src/client/tsup.config.ts` with dual format output (CJS + ESM)
- Configured to bundle TypeScript files while keeping external dependencies external

### 3. Updated Client package.json
- Changed build script from `tsc` to `tsup`
- Updated main/module/types paths to point to dist directory
- Added proper exports field for dual module support
- Added devDependencies for tsup and typescript

### 4. Created Build Script
- Added `scripts/build-client.sh` for easy client building
- Script handles cleanup, building, and packaging

## Building the Client

To build the client package:

```bash
# From the project root
npm run build:client

# Or using the build script directly
./scripts/build-client.sh
```

## Output

The tsup build will create:
- `dist/index.js` - CommonJS build
- `dist/index.mjs` - ESM build  
- `dist/index.d.ts` - TypeScript definitions

## Benefits

1. **Dual Module Support**: Provides both CommonJS and ESM builds
2. **No Import Issues**: Bundles all code, eliminating missing .js extension problems
3. **Better Compatibility**: Works with both CommonJS and ESM consumers
4. **Smaller Package**: Bundled output is more efficient

## Next Steps

To complete the migration:
1. Run `npm install` to install tsup
2. Build the client using the new configuration
3. Test the generated package in consuming services