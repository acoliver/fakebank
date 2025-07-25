#!/usr/bin/env node

import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { parseArgs } from 'util';
import { Account } from '../src/models/Account';
import { AccountSnapshot } from '../src/models/AccountSnapshot';
import { ConsumerService, Consumer } from '../src/services/ConsumerService';
import { config } from '../src/config';
import { logger } from '../src/utils/logger';
import {
  GeneratedAccount,
  GeneratedSnapshot,
  generateAccountMetadata,
  generateOpenedDate,
  generateAccountStatus,
  generateAccountHistory,
  selectAccountTypes,
  generateProgressBar,
  formatNumber,
  calculateSummary
} from './utils/seedHelpers';
import {
  CUSTOMER_SEGMENTS,
  CLI_DEFAULTS,
  SNAPSHOT_SETTINGS
} from './config/seedConfig';
import { generateAccountNumber } from '../src/utils/accountNumberGenerator';

// Parse command line arguments
interface CliOptions {
  limit: number;
  months: number;
  dryRun: boolean;
  clean: boolean;
}

function parseCliArgs(): CliOptions {
  const { values } = parseArgs({
    options: {
      limit: {
        type: 'string',
        short: 'l',
        default: String(CLI_DEFAULTS.limit)
      },
      months: {
        type: 'string',
        short: 'm',
        default: String(CLI_DEFAULTS.months)
      },
      'dry-run': {
        type: 'boolean',
        short: 'd',
        default: CLI_DEFAULTS.dryRun
      },
      clean: {
        type: 'boolean',
        short: 'c',
        default: CLI_DEFAULTS.clean
      },
      help: {
        type: 'boolean',
        short: 'h'
      }
    }
  });

  if (values.help) {
    console.log(`
FakeBank Accounts Seed Data Generator

Usage: npm run seed [options]

Options:
  -l, --limit <number>     Maximum number of consumers to process (default: ${CLI_DEFAULTS.limit})
  -m, --months <number>    Number of months of history to generate (default: ${CLI_DEFAULTS.months})
  -d, --dry-run           Preview changes without saving to database
  -c, --clean             Clean existing data before seeding
  -h, --help              Show this help message

Examples:
  npm run seed                     # Generate data for 100 consumers with 12 months history
  npm run seed -- --limit 50       # Generate data for 50 consumers
  npm run seed -- --months 24      # Generate 24 months of history
  npm run seed -- --dry-run        # Preview without saving
  npm run seed:clean               # Clean and reseed data
`);
    process.exit(0);
  }

  return {
    limit: parseInt(values.limit as string, 10),
    months: parseInt(values.months as string, 10),
    dryRun: values['dry-run'] as boolean,
    clean: values.clean as boolean
  };
}

// Initialize database connection
async function initializeDatabase(): Promise<DataSource> {
  const dataSource = new DataSource({
    type: 'sqlite',
    database: config.database.path,
    entities: [Account, AccountSnapshot],
    synchronize: false,
    logging: false
  });

  await dataSource.initialize();
  return dataSource;
}

// Fetch consumers from consumer service
async function fetchConsumers(limit: number): Promise<Consumer[]> {
  const consumerService = new ConsumerService();
  
  try {
    // Initialize consumer service connection
    await consumerService.initialize();
    
    // For now, we'll simulate fetching consumers since the actual endpoint might not support bulk fetch
    // In a real implementation, you'd call the appropriate endpoint
    console.log(`\n📥 Fetching up to ${limit} consumers from consumer service...`);
    
    // Simulated consumer data - replace with actual API call
    const consumers: Consumer[] = [];
    for (let i = 1; i <= limit; i++) {
      try {
        const consumer = await consumerService.getConsumerById(`consumer-${i}`);
        consumers.push(consumer);
      } catch (error) {
        // If consumer doesn't exist, create a simulated one
        consumers.push({
          id: `consumer-${i}`,
          firstName: `FirstName${i}`,
          lastName: `LastName${i}`,
          email: `user${i}@example.com`,
          status: 'active'
        });
      }
    }
    
    return consumers;
  } catch (error) {
    logger.warn('Could not connect to consumer service, using simulated data', { error });
    
    // Generate simulated consumers
    const consumers: Consumer[] = [];
    for (let i = 1; i <= limit; i++) {
      consumers.push({
        id: `consumer-${i}`,
        firstName: `FirstName${i}`,
        lastName: `LastName${i}`,
        email: `user${i}@example.com`,
        status: 'active'
      });
    }
    
    return consumers;
  }
}

// Clean existing data
async function cleanDatabase(dataSource: DataSource): Promise<void> {
  console.log('\n🧹 Cleaning existing data...');
  
  const accountRepo = dataSource.getRepository(Account);
  const snapshotRepo = dataSource.getRepository(AccountSnapshot);
  
  // Delete all snapshots first (due to foreign key constraints)
  await snapshotRepo.delete({});
  
  // Delete all accounts
  await accountRepo.delete({});
  
  console.log('✅ Database cleaned successfully');
}

// Generate accounts for consumers
function generateAccountsForConsumers(consumers: Consumer[]): GeneratedAccount[] {
  const accounts: GeneratedAccount[] = [];
  
  consumers.forEach((consumer, index) => {
    // Determine customer segment based on distribution
    const segmentRoll = Math.random();
    let cumulativeProbability = 0;
    let selectedSegment = CUSTOMER_SEGMENTS[0];
    
    for (const segment of CUSTOMER_SEGMENTS) {
      cumulativeProbability += segment.percentage;
      if (segmentRoll <= cumulativeProbability) {
        selectedSegment = segment;
        break;
      }
    }
    
    // Select account types for this consumer
    const accountTypes = selectAccountTypes(selectedSegment);
    
    // Generate accounts
    accountTypes.forEach((accountType) => {
      const openedDate = generateOpenedDate(selectedSegment);
      const { status, closedDate } = generateAccountStatus(openedDate);
      
      const account: GeneratedAccount = {
        consumerId: consumer.id,
        accountNumber: generateAccountNumber(accountType),
        accountType,
        status,
        openedDate,
        closedDate,
        metadata: generateAccountMetadata(accountType)
      };
      
      accounts.push(account);
    });
  });
  
  return accounts;
}

// Save data to database
async function saveToDatabase(
  dataSource: DataSource,
  accounts: GeneratedAccount[],
  snapshots: GeneratedSnapshot[]
): Promise<void> {
  const accountRepo = dataSource.getRepository(Account);
  const snapshotRepo = dataSource.getRepository(AccountSnapshot);
  
  console.log('\n💾 Saving to database...');
  
  // Save accounts in batches
  const accountBatchSize = 100;
  const savedAccounts: Account[] = [];
  
  for (let i = 0; i < accounts.length; i += accountBatchSize) {
    const batch = accounts.slice(i, i + accountBatchSize);
    const accountEntities = batch.map(acc => {
      const account = new Account();
      account.consumerId = acc.consumerId;
      account.accountNumber = acc.accountNumber;
      account.accountType = acc.accountType;
      account.status = acc.status;
      account.openedDate = acc.openedDate;
      account.closedDate = acc.closedDate;
      account.metadata = acc.metadata;
      return account;
    });
    
    const saved = await accountRepo.save(accountEntities);
    savedAccounts.push(...saved);
    
    const progress = Math.min(i + accountBatchSize, accounts.length);
    process.stdout.write(`\r  Accounts: ${generateProgressBar(progress, accounts.length)}`);
  }
  console.log(); // New line after progress
  
  // Create account ID mapping
  const accountIdMap = new Map<string, string>();
  savedAccounts.forEach((account, index) => {
    const originalAccount = accounts[index];
    const key = `${originalAccount.consumerId}-${originalAccount.accountNumber}`;
    accountIdMap.set(key, account.id);
  });
  
  // Update snapshot account IDs and save in batches
  const snapshotBatchSize = 500;
  for (let i = 0; i < snapshots.length; i += snapshotBatchSize) {
    const batch = snapshots.slice(i, i + snapshotBatchSize);
    const snapshotEntities = batch.map(snap => {
      const snapshot = new AccountSnapshot();
      // Map the temporary key to the actual account ID
      snapshot.accountId = accountIdMap.get(snap.accountId) || snap.accountId;
      snapshot.statementDate = snap.statementDate;
      snapshot.statementBalance = snap.statementBalance;
      snapshot.paymentAmount = snap.paymentAmount;
      snapshot.interestCharged = snap.interestCharged;
      snapshot.feesCharged = snap.feesCharged;
      snapshot.accountStatus = snap.accountStatus;
      return snapshot;
    });
    
    await snapshotRepo.save(snapshotEntities);
    
    const progress = Math.min(i + snapshotBatchSize, snapshots.length);
    process.stdout.write(`\r  Snapshots: ${generateProgressBar(progress, snapshots.length)}`);
  }
  console.log(); // New line after progress
}

// Main seed function
async function seed(): Promise<void> {
  const options = parseCliArgs();
  
  console.log('🌱 FakeBank Accounts Seed Data Generator');
  console.log('========================================');
  console.log(`Configuration:`);
  console.log(`  - Consumer limit: ${options.limit}`);
  console.log(`  - History months: ${options.months}`);
  console.log(`  - Dry run: ${options.dryRun}`);
  console.log(`  - Clean database: ${options.clean}`);
  
  let dataSource: DataSource | null = null;
  
  try {
    // Initialize database
    if (!options.dryRun) {
      dataSource = await initializeDatabase();
      console.log('✅ Database connection established');
      
      // Clean if requested
      if (options.clean) {
        await cleanDatabase(dataSource);
      }
    }
    
    // Fetch consumers
    const consumers = await fetchConsumers(options.limit);
    console.log(`✅ Fetched ${consumers.length} consumers`);
    
    // Generate accounts
    console.log('\n🏦 Generating accounts...');
    const accounts = generateAccountsForConsumers(consumers);
    console.log(`✅ Generated ${formatNumber(accounts.length)} accounts`);
    
    // Generate snapshots
    console.log('\n📊 Generating account snapshots...');
    const allSnapshots: GeneratedSnapshot[] = [];
    
    accounts.forEach((account, index) => {
      const snapshots = generateAccountHistory(
        account,
        options.months,
        SNAPSHOT_SETTINGS.statementDay
      );
      
      // Set account ID reference (will be updated after save)
      const accountKey = `${account.consumerId}-${account.accountNumber}`;
      snapshots.forEach(snap => {
        snap.accountId = accountKey; // Temporary key, will be replaced with actual ID
      });
      
      allSnapshots.push(...snapshots);
      
      // Update progress
      if ((index + 1) % 10 === 0 || index === accounts.length - 1) {
        process.stdout.write(`\r  Progress: ${generateProgressBar(index + 1, accounts.length)}`);
      }
    });
    console.log(); // New line after progress
    console.log(`✅ Generated ${formatNumber(allSnapshots.length)} snapshots`);
    
    // Calculate summary
    const summary = calculateSummary(accounts, allSnapshots);
    
    // Save to database
    if (!options.dryRun && dataSource) {
      await saveToDatabase(dataSource, accounts, allSnapshots);
      console.log('✅ Data saved successfully');
    }
    
    // Display summary
    console.log('\n📈 Summary Statistics:');
    console.log('=====================');
    console.log(`Total Consumers:              ${formatNumber(summary.totalConsumers)}`);
    console.log(`Total Accounts:               ${formatNumber(summary.totalAccounts)}`);
    console.log(`Total Snapshots:              ${formatNumber(summary.totalSnapshots)}`);
    console.log(`Avg Accounts per Consumer:    ${summary.averageAccountsPerConsumer.toFixed(2)}`);
    console.log(`Avg Snapshots per Account:    ${summary.averageSnapshotsPerAccount.toFixed(2)}`);
    
    console.log('\nAccounts by Type:');
    Object.entries(summary.accountsByType).forEach(([type, count]) => {
      console.log(`  ${type.padEnd(10)} ${formatNumber(count)}`);
    });
    
    console.log('\nAccounts by Status:');
    Object.entries(summary.accountsByStatus).forEach(([status, count]) => {
      console.log(`  ${status.padEnd(10)} ${formatNumber(count)}`);
    });
    
    if (options.dryRun) {
      console.log('\n⚠️  DRY RUN - No data was saved to the database');
    }
    
    console.log('\n✨ Seed data generation completed successfully!');
    
  } catch (error) {
    console.error('\n❌ Error generating seed data:', error);
    process.exit(1);
  } finally {
    if (dataSource) {
      await dataSource.destroy();
    }
  }
}

// Run the seed function
seed().catch(error => {
  console.error('Unhandled error:', error);
  process.exit(1);
});