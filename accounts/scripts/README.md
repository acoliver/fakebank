# Accounts Service Seed Data Generator

A comprehensive tool for generating realistic test data for the FakeBank accounts microservice.

## Overview

The seed data generator creates:
- Realistic account distributions across customer segments
- Multiple account types per customer
- Monthly account snapshots with transaction history
- Proper account numbers with valid checksums
- Realistic balance patterns and fee structures

## Usage

### Basic Usage

```bash
# Generate default seed data (100 consumers, 12 months history)
npm run seed

# Clean existing data and reseed
npm run seed:clean
```

### Command Line Options

```bash
# Generate data for specific number of consumers
npm run seed -- --limit 50

# Generate more historical data
npm run seed -- --months 24

# Preview without saving (dry run)
npm run seed -- --dry-run

# Clean existing data before seeding
npm run seed -- --clean

# Combine options
npm run seed -- --limit 200 --months 18 --clean
```

### Options Reference

| Option | Short | Default | Description |
|--------|-------|---------|-------------|
| `--limit` | `-l` | 100 | Maximum number of consumers to process |
| `--months` | `-m` | 12 | Number of months of history to generate |
| `--dry-run` | `-d` | false | Preview changes without saving to database |
| `--clean` | `-c` | false | Clean existing data before seeding |
| `--help` | `-h` | - | Show help message |

## Customer Segments

The generator creates four customer segments with realistic account distributions:

| Segment | Distribution | Accounts | Avg. Age | Account Types |
|---------|-------------|----------|----------|---------------|
| Basic | 20% | 1-2 | 6 months | Checking, Savings, Credit |
| Standard | 40% | 2-4 | 12 months | Checking, Savings, Credit |
| Established | 30% | 3-6 | 18 months | Checking, Savings, Credit, IRA, 401k |
| Premium | 10% | 4-8 | 24 months | All types including Mortgage |

## Account Types

Each account type has specific characteristics:

### Checking & Savings
- 10-digit account numbers
- Monthly fees (20-30% probability)
- Overdraft protection (checking only)
- Balance volatility patterns

### Credit Cards
- Valid card numbers with Luhn checksums
- Issuer distribution: Visa (40%), Mastercard (30%), Amex (20%), Discover (10%)
- APR range: 12.99% - 29.99%
- Credit limits: $1,000 - $50,000
- Utilization patterns around 30%

### Investment Accounts (IRA/401k)
- Prefixed account numbers (IRA-XXXXXX, 401K-XXXXX)
- Annual growth rates: 7-8%
- Monthly contributions for 401k
- Employer matching for 401k accounts

### Mortgages
- Prefixed account numbers (MTG-XXXXXX)
- Loan amounts: $100,000 - $1,000,000
- Interest rates: 3.0% - 7.5%
- Terms: 15 or 30 years
- Property addresses from predefined list

## Snapshot Generation

Monthly snapshots include:
- Statement balance with realistic volatility
- Payment amounts (for credit and loans)
- Interest charges
- Fee charges
- Account status tracking

Snapshots are generated on the 15th of each month, going back the specified number of months.

## Consumer Integration

The generator attempts to:
1. Connect to the consumer service to fetch real consumer data
2. Fall back to simulated consumer data if the service is unavailable
3. Map accounts to consumer IDs appropriately

## Performance

- Processes accounts in batches of 100
- Processes snapshots in batches of 500
- Shows progress bars during generation
- Provides detailed summary statistics

## Example Output

```
🌱 FakeBank Accounts Seed Data Generator
========================================
Configuration:
  - Consumer limit: 100
  - History months: 12
  - Dry run: false
  - Clean database: false
✅ Database connection established

📥 Fetching up to 100 consumers from consumer service...
✅ Fetched 100 consumers

🏦 Generating accounts...
✅ Generated 354 accounts

📊 Generating account snapshots...
  Progress: [████████████████████████████████████████] 100.0% (354/354)
✅ Generated 3,186 snapshots

💾 Saving to database...
  Accounts: [████████████████████████████████████████] 100.0% (354/354)
  Snapshots: [████████████████████████████████████████] 100.0% (3186/3186)
✅ Data saved successfully

📈 Summary Statistics:
=====================
Total Consumers:              100
Total Accounts:               354
Total Snapshots:              3,186
Avg Accounts per Consumer:    3.54
Avg Snapshots per Account:    9.00

Accounts by Type:
  checking   89
  savings    82
  credit     96
  ira        42
  401k       35
  mortgage   10

Accounts by Status:
  active     341
  closed     12
  suspended  1

✨ Seed data generation completed successfully!
```

## Development

### File Structure

```
scripts/
├── seed-data.ts           # Main seed script
├── config/
│   └── seedConfig.ts      # Configuration constants
└── utils/
    └── seedHelpers.ts     # Helper functions
```

### Key Functions

- `generateAccountsForConsumers()` - Creates accounts based on customer segments
- `generateAccountHistory()` - Creates monthly snapshots
- `generateAccountMetadata()` - Creates type-specific metadata
- `generateMonthlySnapshot()` - Simulates monthly changes

### Adding New Features

1. Update `seedConfig.ts` for new configuration options
2. Add helper functions to `seedHelpers.ts`
3. Update main logic in `seed-data.ts`
4. Test with dry-run mode first

## Troubleshooting

### Database Connection Issues
- Ensure the database file exists at the configured path
- Check database permissions

### Consumer Service Connection
- The generator will use simulated data if the consumer service is unavailable
- Check service URLs in environment configuration

### Memory Issues
- Reduce batch sizes in `seedConfig.ts`
- Process fewer consumers at a time with `--limit`

### Data Validation
- Use `--dry-run` to preview data before saving
- Check summary statistics for anomalies
- Verify account numbers are unique