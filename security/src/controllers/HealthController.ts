import { Request, Response } from 'express';
import { HealthResponse } from '../types/index.js';

export class HealthController {
  public health(_req: Request, res: Response): void {
    const response: HealthResponse = {
      status: 'healthy',
      service: 'security',
      timestamp: new Date().toISOString()
    };
    res.json(response);
  }
}