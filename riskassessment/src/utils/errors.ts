export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class NotYetImplementedError extends AppError {
  constructor(feature: string) {
    super(`Feature not yet implemented: ${feature}`, 501);
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(`${resource} not found`, 404);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super(message, 401);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden') {
    super(message, 403);
  }
}

export class ExternalServiceError extends AppError {
  constructor(service: string, originalError?: unknown) {
    const errorMessage = originalError instanceof Error ? originalError.message : String(originalError);
    super(`External service error from ${service}: ${errorMessage}`, 502);
  }
}

export class RateLimitError extends AppError {
  constructor() {
    super('Too many requests', 429);
  }
}