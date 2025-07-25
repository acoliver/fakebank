import { Request, Response, NextFunction } from 'express';
import { UserService } from '@services/UserService.js';
import { validateRequest, createUserRequestSchema, updateUserRequestSchema } from '@utils/validators.js';
import { UserInfo } from '../types/index.js';
import { NotFoundError } from '@utils/errors.js';

export class UserController {
  private userService: UserService;

  public constructor() {
    this.userService = new UserService();
  }

  public async list(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const users = await this.userService.findAll();
      const userInfos: UserInfo[] = users.map(user => ({
        id: user.id,
        username: user.username,
        role: user.role,
        isActive: user.isActive,
        lastLoginAt: user.lastLoginAt?.toISOString()
      }));
      res.json(userInfos);
    } catch (error) {
      next(error);
    }
  }

  public async get(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      if (!id) {
        throw new NotFoundError('User');
      }
      const user = await this.userService.findById(id);
      
      if (!user) {
        throw new NotFoundError('User');
      }

      const userInfo: UserInfo = {
        id: user.id,
        username: user.username,
        role: user.role,
        isActive: user.isActive,
        lastLoginAt: user.lastLoginAt?.toISOString()
      };
      
      res.json(userInfo);
    } catch (error) {
      next(error);
    }
  }

  public async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = validateRequest(createUserRequestSchema, req.body);
      const user = await this.userService.create(data);
      
      const userInfo: UserInfo = {
        id: user.id,
        username: user.username,
        role: user.role,
        isActive: user.isActive,
        lastLoginAt: user.lastLoginAt?.toISOString()
      };
      
      res.status(201).json(userInfo);
    } catch (error) {
      next(error);
    }
  }

  public async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id!;
      const data = validateRequest(updateUserRequestSchema, req.body);
      const user = await this.userService.update(id, data);
      
      const userInfo: UserInfo = {
        id: user.id,
        username: user.username,
        role: user.role,
        isActive: user.isActive,
        lastLoginAt: user.lastLoginAt?.toISOString()
      };
      
      res.json(userInfo);
    } catch (error) {
      next(error);
    }
  }

  public async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      if (!id) {
        throw new NotFoundError('User');
      }
      await this.userService.deactivate(id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
}