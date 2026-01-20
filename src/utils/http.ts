import type { RetryConfig } from '../types/providers.js';
import {
  ProviderError,
  NetworkError,
  RetryableError,
} from '../errors/index.js';

export interface HttpOptions {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  headers?: Record<string, string> | undefined;
  body?: unknown;
  timeout?: number | undefined;
}

export interface HttpResponse<T> {
  status: number;
  data: T;
}

interface ResolvedRetryConfig {
  maxRetries: number;
  initialDelayMs: number;
  maxDelayMs: number;
}

const DEFAULT_RETRY: ResolvedRetryConfig = {
  maxRetries: 3,
  initialDelayMs: 1000,
  maxDelayMs: 30000,
};

const DEFAULT_TIMEOUT = 30000;

/**
 * Sleep for specified milliseconds
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Fetch with timeout support
 */
async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeout: number
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Check if status code is retryable
 */
function isRetryableStatus(status: number): boolean {
  return status >= 500 || status === 429;
}

/**
 * Calculate exponential backoff delay
 */
function calculateDelay(
  attempt: number,
  initialDelayMs: number,
  maxDelayMs: number
): number {
  const delay = initialDelayMs * Math.pow(2, attempt);
  // Add jitter (0-25% of delay)
  const jitter = delay * Math.random() * 0.25;
  return Math.min(delay + jitter, maxDelayMs);
}

/**
 * Resolve retry config with defaults
 */
function resolveRetryConfig(config?: RetryConfig): ResolvedRetryConfig {
  return {
    maxRetries: config?.maxRetries ?? DEFAULT_RETRY.maxRetries,
    initialDelayMs: config?.initialDelayMs ?? DEFAULT_RETRY.initialDelayMs,
    maxDelayMs: config?.maxDelayMs ?? DEFAULT_RETRY.maxDelayMs,
  };
}

/**
 * Make HTTP request with exponential backoff retry
 *
 * @param provider - Provider name for error messages
 * @param url - Request URL
 * @param options - HTTP options
 * @param retryConfig - Retry configuration
 * @returns HTTP response
 * @throws {ProviderError} for non-retryable API errors
 * @throws {NetworkError} for network failures after retries exhausted
 */
export async function httpRequest<T>(
  provider: string,
  url: string,
  options: HttpOptions,
  retryConfig?: RetryConfig
): Promise<HttpResponse<T>> {
  const retry = resolveRetryConfig(retryConfig);
  const timeout = options.timeout ?? DEFAULT_TIMEOUT;

  const requestInit: RequestInit = {
    method: options.method,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  };

  if (options.body !== undefined) {
    requestInit.body = JSON.stringify(options.body);
  }

  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= retry.maxRetries; attempt++) {
    try {
      const response = await fetchWithTimeout(url, requestInit, timeout);

      if (response.ok) {
        // Handle empty responses (e.g., 204 No Content)
        const text = await response.text();
        const data = text ? (JSON.parse(text) as T) : ({} as T);
        return { status: response.status, data };
      }

      // Check if retryable
      if (isRetryableStatus(response.status)) {
        if (attempt < retry.maxRetries) {
          const delay = calculateDelay(
            attempt,
            retry.initialDelayMs,
            retry.maxDelayMs
          );
          lastError = new RetryableError(
            response.status,
            `Request failed with status ${response.status}`
          );
          await sleep(delay);
          continue;
        }
      }

      // Non-retryable error or retries exhausted
      let errorMessage: string;
      let errorBody: unknown;
      try {
        errorBody = await response.json();
        errorMessage =
          typeof errorBody === 'object' &&
          errorBody !== null &&
          'message' in errorBody
            ? String((errorBody as { message: unknown }).message)
            : `API returned ${response.status}`;
      } catch {
        errorMessage = `API returned ${response.status}`;
      }

      throw new ProviderError(provider, errorMessage, response.status, errorBody);
    } catch (error) {
      if (error instanceof ProviderError) {
        throw error;
      }

      if (error instanceof RetryableError) {
        lastError = error;
        continue;
      }

      // Network error (timeout, connection refused, etc.)
      const isAbortError =
        error instanceof Error && error.name === 'AbortError';
      const message = isAbortError
        ? 'Request timed out'
        : error instanceof Error
          ? error.message
          : 'Unknown network error';

      if (attempt < retry.maxRetries) {
        const delay = calculateDelay(
          attempt,
          retry.initialDelayMs,
          retry.maxDelayMs
        );
        lastError = new NetworkError(
          provider,
          message,
          error instanceof Error ? error : undefined
        );
        await sleep(delay);
        continue;
      }

      throw new NetworkError(
        provider,
        `${message} (after ${retry.maxRetries + 1} attempts)`,
        error instanceof Error ? error : undefined
      );
    }
  }

  // Should not reach here, but just in case
  throw lastError ?? new NetworkError(provider, 'Max retries exceeded');
}

/**
 * Helper to make GET request
 */
export function httpGet<T>(
  provider: string,
  url: string,
  headers?: Record<string, string>,
  retryConfig?: RetryConfig
): Promise<HttpResponse<T>> {
  return httpRequest<T>(
    provider,
    url,
    { method: 'GET', headers: headers ?? {} },
    retryConfig
  );
}

/**
 * Helper to make POST request
 */
export function httpPost<T>(
  provider: string,
  url: string,
  body: unknown,
  headers?: Record<string, string>,
  retryConfig?: RetryConfig
): Promise<HttpResponse<T>> {
  return httpRequest<T>(
    provider,
    url,
    { method: 'POST', headers: headers ?? {}, body },
    retryConfig
  );
}

/**
 * Helper to make PATCH request
 */
export function httpPatch<T>(
  provider: string,
  url: string,
  body: unknown,
  headers?: Record<string, string>,
  retryConfig?: RetryConfig
): Promise<HttpResponse<T>> {
  return httpRequest<T>(
    provider,
    url,
    { method: 'PATCH', headers: headers ?? {}, body },
    retryConfig
  );
}

/**
 * Helper to make DELETE request
 */
export function httpDelete<T>(
  provider: string,
  url: string,
  headers?: Record<string, string>,
  retryConfig?: RetryConfig
): Promise<HttpResponse<T>> {
  return httpRequest<T>(
    provider,
    url,
    { method: 'DELETE', headers: headers ?? {} },
    retryConfig
  );
}
