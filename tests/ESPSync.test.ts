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

  describe('Provider Registration', () => {
    it('should register providers correctly', () => {
      expect(espSync.getRegisteredProviders()).toContain('MockProvider');
    });

    it('should check if provider exists', () => {
      expect(espSync.hasProvider('MockProvider')).toBe(true);
      expect(espSync.hasProvider('Unknown')).toBe(false);
    });

    it('should get provider by name', () => {
      const provider = espSync.getProvider('MockProvider');
      expect(provider).toBe(mockProvider);
    });

    it('should unregister provider', () => {
      expect(espSync.unregisterProvider('MockProvider')).toBe(true);
      expect(espSync.hasProvider('MockProvider')).toBe(false);
    });

    it('should return false when unregistering non-existent provider', () => {
      expect(espSync.unregisterProvider('Unknown')).toBe(false);
    });
  });

  describe('createTemplate', () => {
    it('should create template on a specific provider', async () => {
      const template: EmailTemplate = {
        name: 'Test Template',
        subject: 'Hello World',
        html: '<h1>Hello</h1>',
      };

      const result = await espSync.createTemplate('MockProvider', template);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.provider).toBe('MockProvider');
        expect(result.templateId).toBeDefined();
      }
    });

    it('should return error for non-registered provider', async () => {
      const template: EmailTemplate = {
        name: 'Test',
        subject: 'Test',
        html: '<span>Test</span>',
      };

      const result = await espSync.createTemplate('Unknown', template);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toContain('not registered');
      }
    });

    it('should validate template before creating', async () => {
      const template = {
        name: '',
        subject: 'Subject',
        html: '<div>Content</div>',
      };

      const result = await espSync.createTemplate('MockProvider', template);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toContain('Validation failed');
      }
    });
  });

  describe('Legacy syncToProvider', () => {
    it('should sync template to a specific provider', async () => {
      const template: EmailTemplate = {
        name: 'Test Template',
        subject: 'Hello World',
        html: '<h1>Hello</h1>',
      };

      const result = await espSync.syncToProvider('MockProvider', template);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.provider).toBe('MockProvider');
        expect(result.templateId).toBeDefined();
      }
    });
  });

  describe('syncToAll', () => {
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

  describe('CRUD Operations', () => {
    it('should create, get, update, and delete template', async () => {
      const template: EmailTemplate = {
        name: 'CRUD Test',
        subject: 'Test Subject',
        html: '<h1>Test</h1>',
      };

      // Create
      const createResult = await espSync.createTemplate('MockProvider', template);
      expect(createResult.success).toBe(true);
      if (!createResult.success) return;

      const templateId = createResult.templateId;

      // Get
      const getResult = await espSync.getTemplate('MockProvider', templateId);
      expect(getResult.success).toBe(true);
      if (getResult.success) {
        expect(getResult.template.name).toBe('CRUD Test');
      }

      // Update
      const updateResult = await espSync.updateTemplate('MockProvider', templateId, {
        ...template,
        subject: 'Updated Subject',
      });
      expect(updateResult.success).toBe(true);

      // Delete
      const deleteResult = await espSync.deleteTemplate('MockProvider', templateId);
      expect(deleteResult.success).toBe(true);

      // Verify deleted
      const getAfterDelete = await espSync.getTemplate('MockProvider', templateId);
      expect(getAfterDelete.success).toBe(false);
    });

    it('should list templates', async () => {
      // Create multiple templates
      await espSync.createTemplate('MockProvider', {
        name: 'Template 1',
        subject: 'Subject 1',
        html: '<h1>1</h1>',
      });
      await espSync.createTemplate('MockProvider', {
        name: 'Template 2',
        subject: 'Subject 2',
        html: '<h1>2</h1>',
      });

      const listResult = await espSync.listTemplates('MockProvider');
      expect(listResult.success).toBe(true);
      if (listResult.success) {
        expect(listResult.templates.length).toBeGreaterThanOrEqual(2);
      }
    });
  });
});
