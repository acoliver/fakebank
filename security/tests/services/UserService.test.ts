import { describe, it, expect, vi, beforeEach } from 'vitest';
import bcrypt from 'bcrypt';
import { UserService } from '@services/UserService.js';
import { User } from '@models/User.js';
import { generateUserId } from '@utils/idGenerator.js';
import { createMockUser } from '../utils/testHelpers.js';
import { AppDataSource } from '../../src/database/connection.js';

vi.mock('bcrypt');
vi.mock('@utils/idGenerator.js');
vi.mock('typeorm', () => ({
  DataSource: vi.fn(),
  Entity: () => vi.fn(),
  PrimaryColumn: () => vi.fn(),
  Column: () => vi.fn(),
  CreateDateColumn: () => vi.fn(),
  UpdateDateColumn: () => vi.fn()
}));

describe('UserService', () => {
  let userService: UserService;
  let mockRepository: any;

  beforeEach(() => {
    mockRepository = {
      findOne: vi.fn(),
      find: vi.fn(),
      save: vi.fn(),
      update: vi.fn()
    };
    
    vi.mocked(AppDataSource.getRepository).mockReturnValue(mockRepository);
    userService = new UserService();
    vi.clearAllMocks();
  });

  describe('findById', () => {
    it('should find user by ID', async () => {
      const mockUser = createMockUser();
      mockRepository.findOne.mockResolvedValue(mockUser);

      const user = await userService.findById('U-123-456-789');

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'U-123-456-789' }
      });
      expect(user).toEqual(mockUser);
    });

    it('should return null if user not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      const user = await userService.findById('U-999-999-999');

      expect(user).toBeNull();
    });
  });

  describe('findByUsername', () => {
    it('should find user by username', async () => {
      const mockUser = createMockUser();
      mockRepository.findOne.mockResolvedValue(mockUser);

      const user = await userService.findByUsername('testuser');

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { username: 'testuser' }
      });
      expect(user).toEqual(mockUser);
    });
  });

  describe('findAll', () => {
    it('should return all users', async () => {
      const mockUsers = [
        createMockUser({ username: 'user1' }),
        createMockUser({ username: 'user2' })
      ];
      mockRepository.find.mockResolvedValue(mockUsers);

      const users = await userService.findAll();

      expect(mockRepository.find).toHaveBeenCalled();
      expect(users).toEqual(mockUsers);
    });
  });

  describe('create', () => {
    it('should create user with hashed password [REQ-007]', async () => {
      const hashedPassword = '$2b$10$hashedpassword';
      vi.mocked(bcrypt.hash).mockResolvedValue(hashedPassword as any);
      vi.mocked(generateUserId).mockReturnValue('U-111-222-333');

      const newUser = createMockUser({
        id: 'U-111-222-333',
        username: 'newuser',
        passwordHash: hashedPassword,
        role: 'CUSTOMER_SERVICE'
      });
      mockRepository.save.mockResolvedValue(newUser);

      const createData = {
        username: 'newuser',
        password: 'SecurePass123!',
        role: 'CUSTOMER_SERVICE' as const
      };

      const user = await userService.create(createData);

      expect(bcrypt.hash).toHaveBeenCalledWith('SecurePass123!', 10);
      expect(generateUserId).toHaveBeenCalled();
      expect(mockRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'U-111-222-333',
          username: 'newuser',
          passwordHash: hashedPassword,
          role: 'CUSTOMER_SERVICE',
          isActive: true
        })
      );
      expect(user).toEqual(newUser);
    });

    it('should use bcrypt with 10 rounds [REQ-007]', async () => {
      vi.mocked(bcrypt.hash).mockResolvedValue('hashed' as any);
      vi.mocked(generateUserId).mockReturnValue('U-111-222-333');
      mockRepository.save.mockResolvedValue(createMockUser());

      await userService.create({
        username: 'test',
        password: 'pass',
        role: 'CUSTOMER_SERVICE'
      });

      expect(bcrypt.hash).toHaveBeenCalledWith('pass', 10);
    });
  });

  describe('update', () => {
    it('should update user fields', async () => {
      const existingUser = createMockUser();
      const updatedUser = { ...existingUser, username: 'updatedname' };
      
      mockRepository.findOne.mockResolvedValue(existingUser);
      mockRepository.save.mockResolvedValue(updatedUser);

      const result = await userService.update('U-123-456-789', {
        username: 'updatedname'
      });

      expect(mockRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          username: 'updatedname'
        })
      );
      expect(result).toEqual(updatedUser);
    });

    it('should hash password when updating', async () => {
      const existingUser = createMockUser();
      const hashedPassword = '$2b$10$newhash';
      vi.mocked(bcrypt.hash).mockResolvedValue(hashedPassword as any);
      
      mockRepository.findOne.mockResolvedValue(existingUser);
      mockRepository.save.mockResolvedValue({
        ...existingUser,
        passwordHash: hashedPassword
      });

      await userService.update('U-123-456-789', {
        password: 'NewPass123!'
      });

      expect(bcrypt.hash).toHaveBeenCalledWith('NewPass123!', 10);
      expect(mockRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          passwordHash: hashedPassword
        })
      );
    });
  });

  describe('deactivate', () => {
    it('should set user as inactive', async () => {
      const user = createMockUser({ isActive: true });
      mockRepository.findOne.mockResolvedValue(user);
      mockRepository.save.mockResolvedValue({ ...user, isActive: false });

      await userService.deactivate('U-123-456-789');

      expect(mockRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          isActive: false
        })
      );
    });
  });

  describe('updateLastLogin', () => {
    it('should update lastLoginAt timestamp', async () => {
      const user = createMockUser();
      mockRepository.findOne.mockResolvedValue(user);
      mockRepository.save.mockResolvedValue(user);

      await userService.updateLastLogin('U-123-456-789');

      expect(mockRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          lastLoginAt: expect.any(Date)
        })
      );
    });
  });
});