import type { ErrorResponse } from './types';

export class AccountsClientError extends Error {
  public statusCode?: number;
  public details?: unknown;

  constructor(message: string, statusCode?: number, details?: unknown) {
    super(message);
    this.name = 'AccountsClientError';
    if (statusCode !== undefined) {
      this.statusCode = statusCode;
    }
    if (details !== undefined) {
      this.details = details;
    }
  }
}

export class ValidationError extends AccountsClientError {
  constructor(message: string, details?: unknown) {
    super(message, 400, details);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends AccountsClientError {
  constructor(resource: string, id: string | number) {
    super(`${resource} with id ${id} not found`, 404);
    this.name = 'NotFoundError';
  }
}

export class UnauthorizedError extends AccountsClientError {
  constructor(message = 'Unauthorized') {
    super(message, 401);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends AccountsClientError {
  constructor(message = 'Forbidden') {
    super(message, 403);
    this.name = 'ForbiddenError';
  }
}

export class ConflictError extends AccountsClientError {
  constructor(message: string) {
    super(message, 409);
    this.name = 'ConflictError';
  }
}

export class ServiceUnavailableError extends AccountsClientError {
  constructor(service: string) {
    super(`${service} service is unavailable`, 503);
    this.name = 'ServiceUnavailableError';
  }
}

export class NetworkError extends AccountsClientError {
  constructor(message: string, cause?: Error) {
    super(message, undefined, cause);
    this.name = 'NetworkError';
  }
}

export class TimeoutError extends AccountsClientError {
  constructor(timeout: number) {
    super(`Request timed out after ${timeout}ms`);
    this.name = 'TimeoutError';
  }
}

// Helper function to create appropriate error from response
export function createErrorFromResponse(response: Response, errorData?: ErrorResponse): AccountsClientError {
  const message = errorData?.message || response.statusText || 'Unknown error';
  const details = errorData?.details;

  switch (response.status) {
    case 400:
      return new ValidationError(message, details);
    case 401:
      return new UnauthorizedError(message);
    case 403:
      return new ForbiddenError(message);
    case 404:
      return new NotFoundError('Resource', message);
    case 409:
      return new ConflictError(message);
    case 503:
      return new ServiceUnavailableError('Accounts');
    default:
      return new AccountsClientError(message, response.status, details);
  }
}