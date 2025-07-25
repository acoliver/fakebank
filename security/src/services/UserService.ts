import bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { User } from '@models/User.js';
import { CreateUserRequest, UpdateUserRequest } from '../types/index.js';
import { AppDataSource } from '../database/connection.js';
import { generateUserId } from '@utils/idGenerator.js';
import { config } from '@config/index.js';
import { NotFoundError, ConflictError } from '@utils/errors.js';
import { logger } from '@utils/logger.js';

export class UserService {
  private get userRepository(): Repository<User> {
    return AppDataSource.getRepository(User);
  }

  public async findById(id: string): Promise<User | null> {
    return await this.userRepository.findOne({
      where: { id }
    });
  }

  public async findByUsername(username: string): Promise<User | null> {
    return await this.userRepository.findOne({
      where: { username }
    });
  }

  public async findAll(): Promise<User[]> {
    return await this.userRepository.find({
      order: { createdAt: 'DESC' }
    });
  }

  public async create(data: CreateUserRequest): Promise<User> {
    const existingUser = await this.findByUsername(data.username);
    if (existingUser) {
      throw new ConflictError('Username already exists');
    }

    const passwordHash = await bcrypt.hash(data.password, config.bcrypt.rounds);
    
    const user = new User();
    user.id = generateUserId();
    user.username = data.username;
    user.passwordHash = passwordHash;
    user.role = data.role;
    user.isActive = true;

    const savedUser = await this.userRepository.save(user);
    logger.info(`User created: ${savedUser.username} (${savedUser.id})`);
    
    return savedUser;
  }

  public async update(id: string, data: UpdateUserRequest): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundError('User');
    }

    if (data.username !== undefined) {
      const existingUser = await this.findByUsername(data.username);
      if (existingUser && existingUser.id !== id) {
        throw new ConflictError('Username already exists');
      }
      user.username = data.username;
    }

    if (data.password !== undefined) {
      user.passwordHash = await bcrypt.hash(data.password, config.bcrypt.rounds);
    }

    if (data.role !== undefined) {
      user.role = data.role;
    }

    if (data.isActive !== undefined) {
      user.isActive = data.isActive;
    }

    const updatedUser = await this.userRepository.save(user);
    logger.info(`User updated: ${updatedUser.username} (${updatedUser.id})`);
    
    return updatedUser;
  }

  public async deactivate(id: string): Promise<void> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundError('User');
    }

    user.isActive = false;
    await this.userRepository.save(user);
    logger.info(`User deactivated: ${user.username} (${user.id})`);
  }

  public async updateLastLogin(id: string): Promise<void> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundError('User');
    }

    user.lastLoginAt = new Date();
    await this.userRepository.save(user);
  }
}