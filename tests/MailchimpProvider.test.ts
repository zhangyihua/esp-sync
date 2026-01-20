import { MailchimpProvider } from '../src/providers/MailchimpProvider.js';
import { ConfigurationError } from '../src/errors/index.js';

describe('MailchimpProvider', () => {
  const apiKey = process.env.MAILCHIMP_API_KEY;

  beforeAll(() => {
    if (!apiKey) {
      throw new Error('MAILCHIMP_API_KEY environment variable is required for tests');
    }
  });

  describe('Configuration', () => {
    it('should throw ConfigurationError without apiKey', () => {
      expect(() => new MailchimpProvider({ apiKey: '' })).toThrow(ConfigurationError);
      expect(() => new MailchimpProvider({ apiKey: '' })).toThrow('API key is required');
    });

    it('should throw ConfigurationError with invalid apiKey format (no data center)', () => {
      expect(() => new MailchimpProvider({ apiKey: 'invalidkey' })).toThrow(ConfigurationError);
      expect(() => new MailchimpProvider({ apiKey: 'invalidkey' })).toThrow(
        'Could not extract data center from API key'
      );
    });

    it('should initialize with valid config', () => {
      const p = new MailchimpProvider({ apiKey: apiKey! });
      expect(p.name).toBe('Mailchimp');
    });

    it('should accept explicit dataCenter', () => {
      const p = new MailchimpProvider({
        apiKey: 'somekey',
        dataCenter: 'us21',
      });
      expect(p.name).toBe('Mailchimp');
    });

    it('should accept folderId option', () => {
      const p = new MailchimpProvider({
        apiKey: apiKey!,
        folderId: 'folder123',
      });
      expect(p.name).toBe('Mailchimp');
    });
  });

  describe('API Integration', () => {
    let provider: MailchimpProvider;
    let createdTemplateId: string | undefined;

    beforeAll(() => {
      provider = new MailchimpProvider({ apiKey: apiKey! });
    });

    afterAll(async () => {
      // Cleanup: delete test template if created
      if (createdTemplateId) {
        await provider.deleteTemplate(createdTemplateId);
      }
    });

    it('should list templates from Mailchimp', async () => {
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

    it('should list templates with pagination', async () => {
      const result = await provider.listTemplates({ pageSize: 2 });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.templates.length).toBeLessThanOrEqual(2);
      }
    });

    it('should create template successfully', async () => {
      const template = {
        name: `Test Template ${Date.now()}`,
        subject: 'Test Subject', // Note: Mailchimp doesn't use subject at template level
        html: '<html><body><h1>Hello *|FNAME|*</h1><p>This is a test email.</p></body></html>',
        text: 'Hello *|FNAME|*, This is a test email.',
      };

      const result = await provider.createTemplate(template);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.templateId).toBeDefined();
        expect(result.provider).toBe('Mailchimp');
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
        expect(result.template.metadata).toBeDefined();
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
        html: '<html><body><h1>Updated Hello *|FNAME|*</h1></body></html>',
      };

      const result = await provider.updateTemplate(createdTemplateId, updatedTemplate);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.templateId).toBe(createdTemplateId);
        const details = result.details as Record<string, unknown> | undefined;
        expect(details?.updated).toBe(true);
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
      const result = await provider.getTemplate('999999999');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBeDefined();
      }
    });
  });
});
