import { describe, it, expect, beforeEach } from '@jest/globals';
import { ESPSync } from '../src/core/ESPSync.js';
import { MockProvider } from '../src/providers/MockProvider.js';
import type { EmailTemplate } from '../src/types/index.js';

describe('ESPSync Core', () => {
  let espSync: ESPSync;
  let mockProvider: MockProvider;

  beforeEach(() => {
    espSync = new ESPSync();
    mockProvider = new MockProvider();
    espSync.registerProvider(mockProvider);
  });

  it('should register providers correctly', () => {
    expect(espSync.getRegisteredProviders()).toContain('MockProvider');
  });

  it('should sync template to a specific provider', async () => {
    const template: EmailTemplate = {
      name: 'Test Template',
      subject: 'Hello World',
      html: '<h1>Hello</h1>',
    };

    const result = await espSync.syncToProvider('MockProvider', template);
    expect(result.success).toBe(true);
    expect(result.provider).toBe('MockProvider');
    expect(result.templateId).toBeDefined();
  });

  it('should return error for non-registered provider', async () => {
    const template: EmailTemplate = {
      name: 'Test',
      subject: 'Test',
      html: '<span>Test</span>',
    };

    const result = await espSync.syncToProvider('Unknown', template);
    expect(result.success).toBe(false);
    expect(result.error).toContain('not registered');
  });

  it('should handle sync failures', async () => {
    const template: EmailTemplate = {
      name: 'Fail Template',
      subject: 'Subject',
      html: '<div>Content</div>',
      metadata: { shouldFail: true }
    };

    const result = await espSync.syncToProvider('MockProvider', template);
    expect(result.success).toBe(false);
    expect(result.error).toBe('Simulated sync failure');
  });

  it('should sync to all providers', async () => {
    const template: EmailTemplate = {
      name: 'Broadcast Template',
      subject: 'Subject',
      html: '<h1>Content</h1>',
    };

    const results = await espSync.syncToAll(template);
    expect(results).toHaveLength(1);
    expect(results[0]?.success).toBe(true);
  });
});
