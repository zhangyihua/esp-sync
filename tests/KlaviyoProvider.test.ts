import { KlaviyoProvider } from '../src/providers/KlaviyoProvider.js';
import { ConfigurationError } from '../src/errors/index.js';

describe('KlaviyoProvider', () => {
  const apiKey = process.env.KLAVIYO_API_KEY;

  beforeAll(() => {
    if (!apiKey) {
      throw new Error('KLAVIYO_API_KEY environment variable is required for tests');
    }
  });

  describe('Configuration', () => {
    it('should throw ConfigurationError without apiKey', () => {
      expect(() => new KlaviyoProvider({ apiKey: '' })).toThrow(ConfigurationError);
      expect(() => new KlaviyoProvider({ apiKey: '' })).toThrow('API key is required');
    });

    it('should initialize with valid config', () => {
      const p = new KlaviyoProvider({ apiKey: apiKey! });
      expect(p.name).toBe('Klaviyo');
    });

    it('should accept custom editorType', () => {
      const p = new KlaviyoProvider({
        apiKey: apiKey!,
        editorType: 'SYSTEM_DRAGGABLE',
      });
      expect(p.name).toBe('Klaviyo');
    });
  });

  describe('API Integration', () => {
    let provider: KlaviyoProvider;
    let createdTemplateId: string | undefined;

    beforeAll(() => {
      provider = new KlaviyoProvider({ apiKey: apiKey! });
    });

    afterAll(async () => {
      // Cleanup: delete test template if created
      if (createdTemplateId) {
        await provider.deleteTemplate(createdTemplateId);
      }
    });

    it('should list templates from Klaviyo', async () => {
      const result = await provider.listTemplates();

      if (!result.success) {
        console.log('listTemplates failed:', result.error);
      }
      expect(result.success).toBe(true);
      if (result.success) {
        console.log(`Found ${result.templates.length} templates`);
        expect(Array.isArray(result.templates)).toBe(true);
      }
    });

    it('should create template successfully', async () => {
      const template = {
        name: `Test Template ${Date.now()}`,
        subject: 'Test Subject',
        html: '<h1>Hello {{first_name}}</h1><p>This is a test email.</p>',
        text: 'Hello {{first_name}}, This is a test email.',
      };

      const result = await provider.createTemplate(template);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.templateId).toBeDefined();
        expect(result.provider).toBe('Klaviyo');
        createdTemplateId = result.templateId;
        console.log('Created template:', createdTemplateId);
      }
    });

    it('should get template by id', async () => {
      if (!createdTemplateId) {
        console.log('Skipping: no template created');
        return;
      }

      const result = await provider.getTemplate(createdTemplateId);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.template.id).toBe(createdTemplateId);
        expect(result.template.name).toBeDefined();
        expect(result.template.html).toBeDefined();
        console.log('Retrieved template:', result.template.name);
      }
    });

    it('should update template successfully', async () => {
      if (!createdTemplateId) {
        console.log('Skipping: no template created');
        return;
      }

      const updatedTemplate = {
        name: `Updated Template ${Date.now()}`,
        subject: 'Updated Subject',
        html: '<h1>Updated Hello {{first_name}}</h1>',
      };

      const result = await provider.updateTemplate(createdTemplateId, updatedTemplate);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.templateId).toBe(createdTemplateId);
        console.log('Updated template');
      }
    });

    it('should delete template successfully', async () => {
      if (!createdTemplateId) {
        console.log('Skipping: no template created');
        return;
      }

      const result = await provider.deleteTemplate(createdTemplateId);

      expect(result.success).toBe(true);
      console.log('Deleted template');
      createdTemplateId = undefined; // Already deleted
    });

    it('should handle get non-existent template', async () => {
      const result = await provider.getTemplate('non_existent_id_12345');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBeDefined();
      }
    });
  });
});
