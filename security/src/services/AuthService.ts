import bcrypt from 'bcrypt';
import { LoginRequest, LoginResponse, TokenVerificationResponse, UserInfo } from '../types/index.js';
import { UnauthorizedError } from '@utils/errors.js';
import { UserService } from './UserService.js';
import { TokenService } from './TokenService.js';
import { logger, sanitizeLogData } from '@utils/logger.js';

export class AuthService {
  private userService: UserService;
  private tokenService: TokenService;

  public constructor() {
    this.userService = new UserService();
    this.tokenService = new TokenService();
  }

  public async login(credentials: LoginRequest): Promise<LoginResponse> {
    const user = await this.userService.findByUsername(credentials.username);
    
    if (!user) {
      logger.warn('Login attempt for non-existent user:', sanitizeLogData({ username: credentials.username }));
      throw new UnauthorizedError('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(credentials.password, user.passwordHash);
    
    if (!isPasswordValid) {
      logger.warn('Login attempt with invalid password:', sanitizeLogData({ username: credentials.username }));
      throw new UnauthorizedError('Invalid credentials');
    }

    if (!user.isActive) {
      logger.warn('Login attempt for inactive user:', sanitizeLogData({ username: credentials.username }));
      throw new UnauthorizedError('Account is inactive');
    }

    await this.userService.updateLastLogin(user.id);

    const userInfo: UserInfo = {
      id: user.id,
      username: user.username,
      role: user.role,
      isActive: user.isActive,
      lastLoginAt: user.lastLoginAt?.toISOString()
    };

    const token = this.tokenService.generateToken(userInfo);
    
    logger.info('User logged in successfully:', sanitizeLogData({ username: user.username, userId: user.id }));

    return {
      token,
      user: userInfo
    };
  }

  public async verifyToken(token: string): Promise<TokenVerificationResponse> {
    try {
      const payload = this.tokenService.verifyToken(token);
      
      const user = await this.userService.findById(payload.userId);
      
      if (!user || !user.isActive) {
        return {
          valid: false,
          error: 'User not found or inactive'
        };
      }

      const userInfo: UserInfo = {
        id: user.id,
        username: user.username,
        role: user.role,
        isActive: user.isActive,
        lastLoginAt: user.lastLoginAt?.toISOString()
      };

      return {
        valid: true,
        user: userInfo
      };
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        return {
          valid: false,
          error: error.message
        };
      }
      return {
        valid: false,
        error: 'Invalid token'
      };
    }
  }

  public async refreshToken(token: string): Promise<LoginResponse> {
    const payload = this.tokenService.verifyToken(token);
    
    const user = await this.userService.findById(payload.userId);
    
    if (!user || !user.isActive) {
      throw new UnauthorizedError('User not found or inactive');
    }

    const userInfo: UserInfo = {
      id: user.id,
      username: user.username,
      role: user.role,
      isActive: user.isActive,
      lastLoginAt: user.lastLoginAt?.toISOString()
    };

    const newToken = this.tokenService.refreshToken(token);
    
    logger.info('Token refreshed for user:', sanitizeLogData({ username: user.username, userId: user.id }));

    return {
      token: newToken,
      user: userInfo
    };
  }
}