/**
 * Base error class for all application errors
 */
export class BaseError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly originalError?: Error;

  constructor(
    message: string,
    code: string,
    statusCode: number,
    isOperationalOrCause?: boolean | Error,
  ) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.statusCode = statusCode;
    
    if (isOperationalOrCause instanceof Error) {
      this.isOperational = true;
      this.originalError = isOperationalOrCause;
      this.cause = isOperationalOrCause;
    } else {
      this.isOperational = isOperationalOrCause ?? true;
    }
    
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Error thrown when a feature is not yet implemented
 */
export class NotYetImplementedError extends BaseError {
  constructor(feature: string) {
    super(
      `Feature not yet implemented: ${feature}`,
      'NOT_YET_IMPLEMENTED',
      501,
    );
  }
}

/**
 * Error thrown when authentication fails
 */
export class AuthenticationError extends BaseError {
  constructor(message = 'Authentication failed') {
    super(message, 'AUTHENTICATION_FAILED', 401);
  }
}

/**
 * Error thrown when user lacks required permissions
 */
export class AuthorizationError extends BaseError {
  constructor(message = 'Insufficient permissions') {
    super(message, 'AUTHORIZATION_FAILED', 403);
  }
}

/**
 * Error thrown when requested resource is not found
 */
export class NotFoundError extends BaseError {
  constructor(resource: string, id?: string) {
    const message = id
      ? `${resource} with id ${id} not found`
      : `${resource} not found`;
    super(message, 'NOT_FOUND', 404);
  }
}

/**
 * Error thrown when validation fails
 */
export class ValidationError extends BaseError {
  public readonly errors: Record<string, string[]>;

  constructor(errors: Record<string, string[]>) {
    const message = 'Validation failed';
    super(message, 'VALIDATION_FAILED', 400);
    this.errors = errors;
  }
}

/**
 * Error thrown when external service call fails
 */
export class ServiceError extends BaseError {
  public readonly service: string;

  constructor(service: string, message: string, statusCode = 503) {
    super(message, 'SERVICE_ERROR', statusCode);
    this.service = service;
  }
}

/**
 * Error thrown when rate limit is exceeded
 */
export class RateLimitError extends BaseError {
  public readonly retryAfter?: number;

  constructor(retryAfter?: number) {
    super('Too many requests', 'RATE_LIMIT_EXCEEDED', 429);
    this.retryAfter = retryAfter;
  }
}

/**
 * Check if error is operational (expected) vs programming error
 */
export function isOperationalError(error: unknown): boolean {
  if (error instanceof BaseError) {
    return error.isOperational;
  }
  return false;
}