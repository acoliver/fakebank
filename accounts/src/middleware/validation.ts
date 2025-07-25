import { Request, Response, NextFunction } from 'express';
import { Schema } from 'joi';
import { ValidationError } from '@utils/errors';

export const validateRequest = (schema: Schema, property: 'body' | 'query' | 'params' = 'body') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const details = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));
      
      next(new ValidationError('Validation failed', details));
      return;
    }

    req[property] = value;
    next();
  };
};