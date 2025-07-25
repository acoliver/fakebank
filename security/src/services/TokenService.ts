import jwt, { SignOptions } from 'jsonwebtoken';
import { TokenPayload, UserInfo } from '../types/index.js';
import { config } from '@config/index.js';
import { UnauthorizedError } from '@utils/errors.js';

export class TokenService {
  public generateToken(user: UserInfo): string {
    const payload: Omit<TokenPayload, 'iat' | 'exp'> = {
      userId: user.id,
      username: user.username,
      role: user.role
    };

    return jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn
    } as SignOptions);
  }

  public verifyToken(token: string): TokenPayload {
    try {
      const payload = jwt.verify(token, config.jwt.secret) as TokenPayload;
      return payload;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new UnauthorizedError('Token expired');
      }
      if (error instanceof jwt.JsonWebTokenError) {
        throw new UnauthorizedError('Invalid token');
      }
      throw error;
    }
  }

  public refreshToken(token: string): string {
    const payload = this.verifyToken(token);
    
    const newPayload: Omit<TokenPayload, 'iat' | 'exp'> = {
      userId: payload.userId,
      username: payload.username,
      role: payload.role
    };

    return jwt.sign(newPayload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn
    } as SignOptions);
  }
}