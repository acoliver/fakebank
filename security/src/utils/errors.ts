export class NotYetImplementedError extends Error {
  public constructor(method: string) {
    super(`Method ${method} is not yet implemented`);
    this.name = 'NotYetImplementedError';
  }
}

export class UnauthorizedError extends Error {
  public constructor(message: string = 'Unauthorized') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

export class ValidationError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends Error {
  public constructor(resource: string) {
    super(`${resource} not found`);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}