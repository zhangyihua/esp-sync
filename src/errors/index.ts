/**
 * Base error class for ESP Sync errors
 */
export class ESPSyncError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ESPSyncError';
    // Maintains proper stack trace for where error was thrown (V8 engines)
    const ErrorConstructor = Error as { captureStackTrace?: (target: Error, constructor: unknown) => void };
    if (typeof ErrorConstructor.captureStackTrace === 'function') {
      ErrorConstructor.captureStackTrace(this, this.constructor);
    }
  }
}

/**
 * Error thrown when template validation fails
 */
export class ValidationError extends ESPSyncError {
  public readonly errors: string[];

  constructor(errors: string[]) {
    super(`Validation failed: ${errors.join(', ')}`);
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

/**
 * Error thrown when ESP API returns an error
 */
export class ProviderError extends ESPSyncError {
  public readonly provider: string;
  public readonly statusCode: number | undefined;
  public readonly response: unknown;

  constructor(
    provider: string,
    message: string,
    statusCode?: number,
    response?: unknown
  ) {
    super(`[${provider}] ${message}`);
    this.name = 'ProviderError';
    this.provider = provider;
    this.statusCode = statusCode;
    this.response = response;
  }
}

/**
 * Error thrown when network request fails (retryable)
 */
export class NetworkError extends ESPSyncError {
  public readonly provider: string;
  public readonly cause: Error | undefined;

  constructor(provider: string, message: string, cause?: Error) {
    super(`[${provider}] Network error: ${message}`);
    this.name = 'NetworkError';
    this.provider = provider;
    this.cause = cause;
  }
}

/**
 * Error thrown when provider configuration is invalid
 */
export class ConfigurationError extends ESPSyncError {
  public readonly provider: string;

  constructor(provider: string, message: string) {
    super(`[${provider}] Configuration error: ${message}`);
    this.name = 'ConfigurationError';
    this.provider = provider;
  }
}

/**
 * Internal error indicating request should be retried
 */
export class RetryableError extends ESPSyncError {
  public readonly statusCode: number;

  constructor(statusCode: number, message?: string) {
    super(message ?? `Request failed with status ${statusCode}, will retry`);
    this.name = 'RetryableError';
    this.statusCode = statusCode;
  }
}
