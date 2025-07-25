# Phase 4a – Verification of Core Implementation (initial)

## Verification Steps

1. Verify all tests pass:
   ```bash
   # Run full test suite
   npm test || echo "❌ Tests are failing"
   
   # Check specific test categories
   npm test -- tests/unit --run || echo "❌ Unit tests failing"
   npm test -- tests/integration --run || echo "❌ Integration tests failing"
   npm test -- tests/e2e --run || echo "❌ E2E tests failing"
   ```

2. Check code coverage meets requirements:
   ```bash
   # Generate coverage report
   npm test -- --coverage --run
   
   # Parse coverage summary
   if [ -f coverage/coverage-summary.json ]; then
     coverage=$(cat coverage/coverage-summary.json | grep -o '"lines":{"total":[0-9]*,"covered":[0-9]*,"skipped":[0-9]*,"pct":[0-9.]*}' | grep -o '"pct":[0-9.]*' | cut -d: -f2)
     if (( $(echo "$coverage < 90" | bc -l) )); then
       echo "❌ Code coverage $coverage% is below 90% target"
     else
       echo "✅ Code coverage $coverage% meets target"
     fi
   else
     echo "❌ Coverage report not generated"
   fi
   ```

3. Verify no stubs remain:
   ```bash
   # Check for NotYetImplemented
   grep -r "NotYetImplemented" src --include="*.ts" | grep -v "class NotYetImplemented" && echo "❌ Found remaining stubs" || echo "✅ All stubs replaced"
   
   # Check for TODO comments
   grep -r "TODO" src --include="*.ts" && echo "⚠️  Found TODO comments"
   ```

4. Test customer ID generation:
   ```bash
   # Start server and test ID format
   npm start > /tmp/server.log 2>&1 &
   SERVER_PID=$!
   sleep 5
   
   # Create a customer and check ID format
   response=$(curl -s -X POST http://localhost:3000/api/v1/customers \
     -H "Authorization: Bearer test-editor-key" \
     -H "Content-Type: application/json" \
     -d '{"firstName":"Test","lastName":"User","email":"test@example.com","phone":"555-1234","address":"123 Main St","city":"Anytown","state":"CA","zip":"12345","ssn":"123-45-6789"}')
   
   echo "$response" | grep -E '"id":"[A-Z]-[0-9]{3}-[0-9]{3}-[0-9]{3}"' || echo "❌ Customer ID format incorrect"
   
   kill $SERVER_PID
   ```

5. Test SSN search restrictions:
   ```bash
   # Test GET request for SSN search (should fail)
   curl -f -X GET "http://localhost:3000/api/v1/customers?ssn=123-45-6789" \
     -H "Authorization: Bearer test-viewer-key" 2>/dev/null && echo "❌ SSN search works with GET" || echo "✅ SSN search blocked on GET"
   
   # Test POST search endpoint
   curl -s -X POST http://localhost:3000/api/v1/customers/search \
     -H "Authorization: Bearer test-viewer-key" \
     -H "Content-Type: application/json" \
     -d '{"ssn":"123-45-6789"}' | grep -q "customer" || echo "❌ SSN POST search not working"
   ```

6. Verify implementation quality:
   ```bash
   # No 'any' types
   grep -r "\bany\b" src --include="*.ts" | grep -v "// any" && echo "❌ Found 'any' types" || echo "✅ No 'any' types"
   
   # Check complexity
   npx eslint src --ext .ts --rule 'complexity: ["error", 20]' --no-eslintrc || echo "❌ Complexity violations"
   
   # TypeScript compilation
   npx tsc --noEmit || echo "❌ TypeScript compilation errors"
   ```

7. Test rate limiting:
   ```bash
   # Make multiple requests to test rate limiting
   for i in {1..101}; do
     curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/api/v1/customers \
       -H "Authorization: Bearer test-viewer-key"
   done | grep -q "429" || echo "❌ Rate limiting not working"
   ```

8. Verify database and seeding:
   ```bash
   # Check if database file exists
   test -f customer.db || test -f data/customer.db || echo "❌ Database file not found"
   
   # Check seed data was created
   curl -s http://localhost:3000/api/v1/customers \
     -H "Authorization: Bearer test-viewer-key" | grep -q '"id"' || echo "❌ No seed data found"
   ```

9. Verify all checklist items are marked complete:
   ```bash
   unchecked=$(grep -c '\[ \]' project-plans/initial/04-core-implementation.md)
   if [ "$unchecked" -gt 0 ]; then
     echo "❌ Found $unchecked unchecked items in Phase 4"
   fi
   ```

## Outcome
If all checks pass, emit: ✅ Phase 4 verification complete
Otherwise, list all ❌ failures found above.