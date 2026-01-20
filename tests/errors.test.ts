import { describe, it, expect } from '@jest/globals';
import {
  ESPSyncError,
  ValidationError,
  ProviderError,
  NetworkError,
  ConfigurationError,
  RetryableError,
} from '../src/errors/index.js';

describe('Custom Error Classes', () => {
  describe('ESPSyncError', () => {
    it('should have correct name and message', () => {
      const error = new ESPSyncError('Test error');
      expect(error.name).toBe('ESPSyncError');
      expect(error.message).toBe('Test error');
      expect(error instanceof Error).toBe(true);
    });
  });

  describe('ValidationError', () => {
    it('should have correct name and errors array', () => {
      const errors = ['Field 1 is required', 'Field 2 is invalid'];
      const error = new ValidationError(errors);

      expect(error.name).toBe('ValidationError');
      expect(error.errors).toEqual(errors);
      expect(error.message).toBe('Validation failed: Field 1 is required, Field 2 is invalid');
      expect(error instanceof ESPSyncError).toBe(true);
    });
  });

  describe('ProviderError', () => {
    it('should have correct name, provider, and status code', () => {
      const error = new ProviderError('SendGrid', 'API error', 401, { code: 'unauthorized' });

      expect(error.name).toBe('ProviderError');
      expect(error.provider).toBe('SendGrid');
      expect(error.statusCode).toBe(401);
      expect(error.response).toEqual({ code: 'unauthorized' });
      expect(error.message).toBe('[SendGrid] API error');
      expect(error instanceof ESPSyncError).toBe(true);
    });

    it('should work without optional parameters', () => {
      const error = new ProviderError('Klaviyo', 'Generic error');

      expect(error.provider).toBe('Klaviyo');
      expect(error.statusCode).toBeUndefined();
      expect(error.response).toBeUndefined();
    });
  });

  describe('NetworkError', () => {
    it('should have correct name, provider, and cause', () => {
      const cause = new Error('Connection refused');
      const error = new NetworkError('Brevo', 'Connection failed', cause);

      expect(error.name).toBe('NetworkError');
      expect(error.provider).toBe('Brevo');
      expect(error.cause).toBe(cause);
      expect(error.message).toBe('[Brevo] Network error: Connection failed');
      expect(error instanceof ESPSyncError).toBe(true);
    });

    it('should work without cause', () => {
      const error = new NetworkError('Mandrill', 'Timeout');

      expect(error.provider).toBe('Mandrill');
      expect(error.cause).toBeUndefined();
    });
  });

  describe('ConfigurationError', () => {
    it('should have correct name and provider', () => {
      const error = new ConfigurationError('AmazonSES', 'Missing region');

      expect(error.name).toBe('ConfigurationError');
      expect(error.provider).toBe('AmazonSES');
      expect(error.message).toBe('[AmazonSES] Configuration error: Missing region');
      expect(error instanceof ESPSyncError).toBe(true);
    });
  });

  describe('RetryableError', () => {
    it('should have correct name and status code', () => {
      const error = new RetryableError(503, 'Service unavailable');

      expect(error.name).toBe('RetryableError');
      expect(error.statusCode).toBe(503);
      expect(error.message).toBe('Service unavailable');
      expect(error instanceof ESPSyncError).toBe(true);
    });

    it('should use default message if not provided', () => {
      const error = new RetryableError(429);

      expect(error.statusCode).toBe(429);
      expect(error.message).toBe('Request failed with status 429, will retry');
    });
  });
});
