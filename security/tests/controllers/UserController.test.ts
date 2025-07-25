import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import { UserController } from '@controllers/UserController.js';
import { UserService } from '@services/UserService.js';
import { createMockUser } from '../utils/testHelpers.js';
import { ZodError } from 'zod';

vi.mock('@services/UserService.js');

describe('UserController', () => {
  let userController: UserController;
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;
  let mockUserService: any;

  beforeEach(() => {
    mockUserService = {
      findAll: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      deactivate: vi.fn()
    };
    UserService.prototype.findAll = mockUserService.findAll;
    UserService.prototype.findById = mockUserService.findById;
    UserService.prototype.create = mockUserService.create;
    UserService.prototype.update = mockUserService.update;
    UserService.prototype.deactivate = mockUserService.deactivate;
    
    userController = new UserController();
    
    mockReq = {
      body: {},
      params: {},
      user: {
        id: 'U-999-999-999',
        username: 'admin',
        role: 'SUPERVISOR',
        isActive: true
      }
    };
    mockRes = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
      send: vi.fn()
    };
    mockNext = vi.fn();
    
    vi.clearAllMocks();
  });

  describe('list', () => {
    it('should return all users for SUPERVISOR role [REQ-018]', async () => {
      const mockUsers = [
        createMockUser({ username: 'user1' }),
        createMockUser({ username: 'user2' })
      ];
      mockUserService.findAll.mockResolvedValue(mockUsers);

      await userController.list(mockReq as Request, mockRes as Response, mockNext);

      expect(mockUserService.findAll).toHaveBeenCalled();
      expect(mockRes.json).toHaveBeenCalledWith([
        expect.objectContaining({ username: 'user1' }),
        expect.objectContaining({ username: 'user2' })
      ]);
    });
  });

  describe('get', () => {
    it('should return user by ID', async () => {
      mockReq.params = { id: 'U-123-456-789' };
      const mockUser = createMockUser();
      mockUserService.findById.mockResolvedValue(mockUser);

      await userController.get(mockReq as Request, mockRes as Response, mockNext);

      expect(mockUserService.findById).toHaveBeenCalledWith('U-123-456-789');
      expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({
        id: mockUser.id,
        username: mockUser.username,
        role: mockUser.role,
        isActive: mockUser.isActive
      }));
    });
  });

  describe('create', () => {
    it('should create new user with valid data [REQ-002]', async () => {
      mockReq.body = {
        username: 'newuser',
        password: 'SecurePass123!',
        role: 'CUSTOMER_SERVICE'
      };
      const mockUser = createMockUser({
        username: 'newuser',
        role: 'CUSTOMER_SERVICE'
      });
      mockUserService.create.mockResolvedValue(mockUser);

      await userController.create(mockReq as Request, mockRes as Response, mockNext);

      expect(mockUserService.create).toHaveBeenCalledWith({
        username: 'newuser',
        password: 'SecurePass123!',
        role: 'CUSTOMER_SERVICE'
      });
      expect(mockRes.status).toHaveBeenCalledWith(201);
      expect(mockRes.json).toHaveBeenCalledWith({
        id: mockUser.id,
        username: mockUser.username,
        role: mockUser.role,
        isActive: mockUser.isActive,
        lastLoginAt: mockUser.lastLoginAt?.toISOString()
      });
    });

    it('should validate create user request', async () => {
      mockReq.body = {
        username: '',
        password: 'short',
        role: 'INVALID'
      };

      await userController.create(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(ZodError));
      expect(mockUserService.create).not.toHaveBeenCalled();
    });

    it('should not return password hash in response', async () => {
      mockReq.body = {
        username: 'newuser',
        password: 'SecurePass123!',
        role: 'CUSTOMER_SERVICE'
      };
      const mockUser = createMockUser({ username: 'newuser' });
      delete (mockUser as any).passwordHash;
      mockUserService.create.mockResolvedValue(mockUser);

      await userController.create(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.json).toHaveBeenCalled();
      const response = (mockRes.json as any).mock.calls[0][0];
      expect(response).not.toHaveProperty('passwordHash');
    });
  });

  describe('update', () => {
    it('should update user with valid data', async () => {
      mockReq.params = { id: 'U-123-456-789' };
      mockReq.body = { username: 'updateduser' };
      const mockUser = createMockUser({ username: 'updateduser' });
      mockUserService.update.mockResolvedValue(mockUser);

      await userController.update(mockReq as Request, mockRes as Response, mockNext);

      expect(mockUserService.update).toHaveBeenCalledWith('U-123-456-789', {
        username: 'updateduser'
      });
      expect(mockRes.json).toHaveBeenCalledWith({
        id: mockUser.id,
        username: mockUser.username,
        role: mockUser.role,
        isActive: mockUser.isActive,
        lastLoginAt: mockUser.lastLoginAt?.toISOString()
      });
    });

    it('should validate update request', async () => {
      mockReq.params = { id: 'U-123-456-789' };
      mockReq.body = {}; // Empty update

      await userController.update(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(ZodError));
      expect(mockUserService.update).not.toHaveBeenCalled();
    });

    it('should allow role update for SUPERVISOR', async () => {
      mockReq.params = { id: 'U-123-456-789' };
      mockReq.body = { role: 'BRANCH_MANAGER' };
      const mockUser = createMockUser({ role: 'BRANCH_MANAGER' });
      mockUserService.update.mockResolvedValue(mockUser);

      await userController.update(mockReq as Request, mockRes as Response, mockNext);

      expect(mockUserService.update).toHaveBeenCalledWith('U-123-456-789', {
        role: 'BRANCH_MANAGER'
      });
    });
  });

  describe('delete', () => {
    it('should deactivate user for SUPERVISOR role', async () => {
      mockReq.params = { id: 'U-123-456-789' };
      mockUserService.deactivate.mockResolvedValue(undefined);

      await userController.delete(mockReq as Request, mockRes as Response, mockNext);

      expect(mockUserService.deactivate).toHaveBeenCalledWith('U-123-456-789');
      expect(mockRes.status).toHaveBeenCalledWith(204);
      expect(mockRes.send).toHaveBeenCalled();
    });
  });
});