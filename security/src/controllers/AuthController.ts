import { Request, Response, NextFunction } from 'express';
import { AuthService } from '@services/AuthService.js';
import { validateRequest, loginRequestSchema, tokenVerificationRequestSchema } from '@utils/validators.js';

export class AuthController {
  private authService: AuthService;

  public constructor() {
    this.authService = new AuthService();
  }

  public async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const credentials = validateRequest(loginRequestSchema, req.body);
      const result = await this.authService.login(credentials);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  public async verify(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { token } = validateRequest(tokenVerificationRequestSchema, req.body);
      const result = await this.authService.verifyToken(token);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  public async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { token } = validateRequest(tokenVerificationRequestSchema, req.body);
      const result = await this.authService.refreshToken(token);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
}