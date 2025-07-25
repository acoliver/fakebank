# Phase 7 – Seed Data Generator (accounts)

## Goal

Create a post-deployment script that generates realistic account data aligned with the consumer service's seed data. The script should create a diverse distribution of account types, realistic transaction histories, and proper monthly snapshots for testing and demonstration purposes.

## Deliverables

### Seed Data Script
- `scripts/seed-data.ts` - Main seed data generation script
- `scripts/utils/seedHelpers.ts` - Helper functions for data generation
- `scripts/config/seedConfig.ts` - Configuration for data distribution

### Script Features
- Connects to consumer service to fetch existing consumers
- Creates realistic account distribution:
  - 20% basic customers (checking only)
  - 40% standard customers (checking + savings + 1 credit card)
  - 30% established customers (multiple accounts including investments)
  - 10% premium customers (full suite with multiple credit cards)
- Generates 0-24 months of history based on account age
- Creates monthly snapshots with realistic patterns:
  - Regular payments for credit cards
  - Salary deposits for checking accounts
  - Interest accrual for savings
  - Investment growth/volatility for retirement accounts
  - Mortgage payment patterns

### Data Generation Rules
- Account numbers follow proper formats with valid checksums
- Credit card expiry dates 2-5 years in future
- CVV codes are realistic 3-4 digit numbers
- Statement dates properly calculated (15th or next business day)
- Realistic balance progressions:
  - Credit utilization patterns (30-70% typical)
  - Savings growth with occasional withdrawals
  - Investment accounts with market-like variations
  - Checking accounts with income/expense cycles

### Integration Features
- Verify consumer service availability before starting
- Handle missing consumers gracefully
- Support incremental runs (don't duplicate data)
- Configurable via environment variables:
  - Number of accounts to generate
  - Historical data depth
  - Consumer service URL
- Progress reporting during generation
- Summary statistics after completion

### CLI Interface
```bash
# Generate seed data for all consumers
npm run seed

# Generate with options
npm run seed -- --limit 100 --months 12

# Dry run mode
npm run seed -- --dry-run

# Clear existing data first
npm run seed -- --clean
```

## Checklist (implementer)

- [ ] Create seed data script structure
- [ ] Implement consumer service data fetching
- [ ] Create account distribution logic
- [ ] Implement account number generators with validation
- [ ] Add monthly snapshot generation
- [ ] Create realistic balance progression algorithms
- [ ] Add transaction patterns by account type
- [ ] Implement statement date calculations
- [ ] Add progress reporting
- [ ] Create summary statistics output
- [ ] Add CLI argument parsing
- [ ] Implement dry-run mode
- [ ] Add data cleanup option
- [ ] Handle incremental runs
- [ ] Add error handling and rollback
- [ ] Create seed configuration file
- [ ] Write script documentation

## Self-verify

```bash
# Check script files exist
test -f scripts/seed-data.ts || echo "Seed script missing"
test -f scripts/utils/seedHelpers.ts || echo "Seed helpers missing"
test -f scripts/config/seedConfig.ts || echo "Seed config missing"

# Build the scripts
npm run build

# Test dry run mode
npm run seed -- --dry-run --limit 10

# Test connection to consumer service
CONSUMER_SERVICE_URL=http://localhost:3000 npm run seed -- --dry-run --limit 1

# Check for proper error handling
CONSUMER_SERVICE_URL=http://invalid:9999 npm run seed -- --limit 1
# Should fail gracefully with clear error

# Run with small dataset
npm run seed -- --limit 5 --months 3

# Verify data was created
npm run dev
# Then check: curl http://localhost:3002/api/v1/health/detailed

# Check account distribution
# Query database to verify distribution matches expected percentages

# Run full test suite one more time
npm test
```

## Continue to Phase 8

After completing all checklist items and self-verification, proceed to Phase 8 - Final Testing and Documentation.