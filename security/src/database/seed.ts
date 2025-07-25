import bcrypt from 'bcrypt';
import { AppDataSource } from './connection.js';
import { User } from '@models/User.js';
import { generateUserId } from '@utils/idGenerator.js';
import { logger } from '@utils/logger.js';
import { config } from '@config/index.js';

interface SeedUser {
  username: string;
  password: string;
  role: 'CUSTOMER_SERVICE' | 'BRANCH_MANAGER' | 'SUPERVISOR' | 'INFORMATION';
}

const seedUsers: SeedUser[] = [
  { username: 'admin', password: 'Admin123!', role: 'SUPERVISOR' },
  { username: 'manager1', password: 'Manager123!', role: 'BRANCH_MANAGER' },
  { username: 'manager2', password: 'Manager123!', role: 'BRANCH_MANAGER' },
  { username: 'cs_agent1', password: 'Agent123!', role: 'CUSTOMER_SERVICE' },
  { username: 'cs_agent2', password: 'Agent123!', role: 'CUSTOMER_SERVICE' },
  { username: 'analyst1', password: 'Analyst123!', role: 'INFORMATION' }
];

export async function seedDatabase(): Promise<void> {
  if (config.env === 'test') {
    logger.info('Skipping seed data in test environment');
    return;
  }

  const userRepository = AppDataSource.getRepository(User);
  
  for (const seedUser of seedUsers) {
    try {
      const existingUser = await userRepository.findOne({
        where: { username: seedUser.username }
      });

      if (!existingUser) {
        const passwordHash = await bcrypt.hash(seedUser.password, config.bcrypt.rounds);
        
        const user = new User();
        user.id = generateUserId();
        user.username = seedUser.username;
        user.passwordHash = passwordHash;
        user.role = seedUser.role;
        user.isActive = true;

        await userRepository.save(user);
        logger.info(`Created seed user: ${seedUser.username}`);
      }
    } catch (error) {
      logger.error(`Error creating seed user ${seedUser.username}:`, error);
    }
  }
  
  logger.info('Seed data initialization complete');
}