/**
 * HTTP mock utilities for testing providers
 */

interface MockResponse {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
  text: () => Promise<string>;
}

interface MockCall {
  url: string;
  options: RequestInit;
}

let mockResponses: Map<string, MockResponse> = new Map();
let mockCalls: MockCall[] = [];

/**
 * Setup mock fetch for tests
 */
export function setupFetchMock(): void {
  mockResponses = new Map();
  mockCalls = [];

  global.fetch = async (
    input: RequestInfo | URL,
    init?: RequestInit
  ): Promise<Response> => {
    const url = typeof input === 'string' ? input : input.toString();
    mockCalls.push({ url, options: init ?? {} });

    const mockResponse = mockResponses.get(url);
    if (mockResponse) {
      return mockResponse as unknown as Response;
    }

    // Default: return 404
    return {
      ok: false,
      status: 404,
      json: async () => ({ error: 'Not found' }),
      text: async () => JSON.stringify({ error: 'Not found' }),
    } as unknown as Response;
  };
}

/**
 * Reset mock state
 */
export function resetFetchMock(): void {
  mockResponses.clear();
  mockCalls = [];
}

/**
 * Add a mock response for a URL
 */
export function mockFetchResponse(
  url: string,
  data: unknown,
  status = 200
): void {
  mockResponses.set(url, {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
    text: async () => JSON.stringify(data),
  });
}

/**
 * Add a mock response that matches URL pattern
 */
export function mockFetchResponsePattern(
  pattern: RegExp,
  data: unknown,
  status = 200
): void {
  const originalFetch = global.fetch;
  global.fetch = async (
    input: RequestInfo | URL,
    init?: RequestInit
  ): Promise<Response> => {
    const url = typeof input === 'string' ? input : input.toString();
    mockCalls.push({ url, options: init ?? {} });

    if (pattern.test(url)) {
      return {
        ok: status >= 200 && status < 300,
        status,
        json: async () => data,
        text: async () => JSON.stringify(data),
      } as unknown as Response;
    }

    return originalFetch(input, init);
  };
}

/**
 * Get all fetch calls
 */
export function getFetchCalls(): MockCall[] {
  return [...mockCalls];
}

/**
 * Get last fetch call
 */
export function getLastFetchCall(): MockCall | undefined {
  return mockCalls[mockCalls.length - 1];
}
