# Phase 4b – Integration Services Checkpoint (accounts)

## Goal

Check availability of dependent service client libraries. This is a BLOCKING checkpoint - we wait until services are ready before proceeding to avoid rework.

## Checkpoint Steps

1. **Check Consumer Service Client Availability**
   ```bash
   echo "Checking for consumer service client..."
   MAX_ATTEMPTS=60  # 30 minutes with 30-second intervals
   ATTEMPT=0
   
   while [ $ATTEMPT -lt $MAX_ATTEMPTS ]; do
     if [ -d "../consumer/client/dist" ] && [ -f "../consumer/client/dist/index.js" ]; then
       echo "✅ Consumer client library available"
       # Link the local package
       cd ../consumer/client && npm link
       cd ../../accounts && npm link @fakebank/customer-client
       CONSUMER_READY=true
       break
     else
       ATTEMPT=$((ATTEMPT + 1))
       echo "⏳ Consumer client not ready yet (attempt $ATTEMPT/$MAX_ATTEMPTS)"
       echo "   Waiting 30 seconds before next check..."
       sleep 30
     fi
   done
   
   if [ "$CONSUMER_READY" != "true" ]; then
     echo "❌ Consumer client not available after 30 minutes"
     echo "Please ensure the consumer service is being developed in parallel"
     exit 1
   fi
   ```

2. **Check Security Service Client Availability**
   ```bash
   echo "Checking for security service client..."
   MAX_ATTEMPTS=60  # 30 minutes with 30-second intervals
   ATTEMPT=0
   
   while [ $ATTEMPT -lt $MAX_ATTEMPTS ]; do
     if [ -d "../security/client/dist" ] && [ -f "../security/client/dist/index.js" ]; then
       echo "✅ Security client library available"
       # Link the local package
       cd ../security/client && npm link
       cd ../../accounts && npm link @fakebank/security-client
       SECURITY_READY=true
       break
     else
       ATTEMPT=$((ATTEMPT + 1))
       echo "⏳ Security client not ready yet (attempt $ATTEMPT/$MAX_ATTEMPTS)"
       echo "   Waiting 30 seconds before next check..."
       sleep 30
     fi
   done
   
   if [ "$SECURITY_READY" != "true" ]; then
     echo "❌ Security client not available after 30 minutes"
     echo "Please ensure the security service is being developed in parallel"
     exit 1
   fi
   ```

3. **Verify Client Package Contents**
   ```bash
   echo "Verifying consumer client exports..."
   node -e "
   try {
     const client = require('@fakebank/customer-client');
     if (!client.CustomerClient) {
       console.error('❌ CustomerClient not exported');
       process.exit(1);
     }
     console.log('✅ Consumer client verified');
   } catch (e) {
     console.error('❌ Failed to load consumer client:', e.message);
     process.exit(1);
   }
   "
   
   echo "Verifying security client exports..."
   node -e "
   try {
     const client = require('@fakebank/security-client');
     if (!client.SecurityClient) {
       console.error('❌ SecurityClient not exported');
       process.exit(1);
     }
     console.log('✅ Security client verified');
   } catch (e) {
     console.error('❌ Failed to load security client:', e.message);
     process.exit(1);
   }
   "
   ```

4. **Update Service Implementations**
   After verification passes, update the service implementations to use real clients:
   ```bash
   echo "✅ Both client libraries are available and verified"
   echo "📝 TODO: Update src/services/ConsumerService.ts to use @fakebank/customer-client"
   echo "📝 TODO: Update src/services/SecurityService.ts to use @fakebank/security-client"
   echo ""
   echo "Proceeding with Phase 5..."
   ```

## Checkpoint Behavior

- **Blocking**: This checkpoint will wait up to 30 minutes for each service
- **Automated**: Checks every 30 seconds for client availability
- **Fail-safe**: If services aren't ready after 30 minutes, the process stops
- **No mocks**: We wait for real implementations to avoid rework

## Rationale

By waiting for the real client libraries:
1. We avoid writing mock implementations that will be discarded
2. We ensure integration tests use real contracts from the start
3. We catch integration issues early
4. We maintain consistency across all three services

## When This Runs

This checkpoint automatically executes:
- After Phase 4 (Core Implementation) completes
- Before Phase 5 (Integration & Search) begins
- Can be run manually with: `bash project-plans/initial/04b-integration-checkpoint.md`