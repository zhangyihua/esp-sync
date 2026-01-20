import { describe, it, expect, beforeEach } from '@jest/globals';
import { TemplateValidator } from '../src/core/TemplateValidator.js';
import { MockProvider } from '../src/providers/MockProvider.js';
import { SendGridProvider } from '../src/providers/SendGridProvider.js';
import { KlaviyoProvider } from '../src/providers/KlaviyoProvider.js';
import { MailchimpProvider } from '../src/providers/MailchimpProvider.js';
import { MandrillProvider } from '../src/providers/MandrillProvider.js';
import { BrevoProvider } from '../src/providers/BrevoProvider.js';
import { AmazonSESProvider } from '../src/providers/AmazonSESProvider.js';
import { ValidationError, ConfigurationError } from '../src/errors/index.js';
import type { EmailTemplate } from '../src/types/index.js';

describe('TemplateValidator', () => {
  it('should throw ValidationError if name is missing', () => {
    const template = { subject: 'S', html: '<h1>H</h1>' } as EmailTemplate;
    expect(() => TemplateValidator.validate(template)).toThrow(ValidationError);
    expect(() => TemplateValidator.validate(template)).toThrow('Template name is required');
  });

  it('should throw ValidationError if subject is missing', () => {
    const template = { name: 'N', html: '<h1>H</h1>' } as EmailTemplate;
    expect(() => TemplateValidator.validate(template)).toThrow(ValidationError);
    expect(() => TemplateValidator.validate(template)).toThrow('Template subject is required');
  });

  it('should throw ValidationError if html is missing', () => {
    const template = { name: 'N', subject: 'S' } as EmailTemplate;
    expect(() => TemplateValidator.validate(template)).toThrow(ValidationError);
    expect(() => TemplateValidator.validate(template)).toThrow('Template HTML content is required');
  });

  it('should throw ValidationError if html is not valid HTML', () => {
    const template: EmailTemplate = { name: 'N', subject: 'S', html: 'Plain text' };
    expect(() => TemplateValidator.validate(template)).toThrow(ValidationError);
    expect(() => TemplateValidator.validate(template)).toThrow('Template HTML content seems invalid');
  });

  it('should pass validation for valid template', () => {
    const template: EmailTemplate = {
      name: 'Valid Template',
      subject: 'Valid Subject',
      html: '<h1>Valid HTML</h1>',
    };
    expect(() => TemplateValidator.validate(template)).not.toThrow();
  });
});

describe('MockProvider', () => {
  let provider: MockProvider;

  beforeEach(() => {
    provider = new MockProvider();
    provider.clear();
  });

  it('should have correct name', () => {
    expect(provider.name).toBe('MockProvider');
  });

  it('should create template successfully', async () => {
    const template: EmailTemplate = {
      name: 'Test',
      subject: 'Subject',
      html: '<h1>Content</h1>',
    };

    const result = await provider.createTemplate(template);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.templateId).toMatch(/^mock-/);
    }
  });

  it('should simulate failure when metadata.shouldFail is true', async () => {
    const template: EmailTemplate = {
      name: 'Fail Test',
      subject: 'Subject',
      html: '<h1>Content</h1>',
      metadata: { shouldFail: true },
    };

    const result = await provider.createTemplate(template);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe('Simulated sync failure');
    }
  });

  it('should get template by id', async () => {
    const template: EmailTemplate = {
      name: 'Get Test',
      subject: 'Subject',
      html: '<h1>Content</h1>',
    };

    const createResult = await provider.createTemplate(template);
    if (!createResult.success) return;

    const getResult = await provider.getTemplate(createResult.templateId);
    expect(getResult.success).toBe(true);
    if (getResult.success) {
      expect(getResult.template.name).toBe('Get Test');
    }
  });

  it('should return error for non-existent template', async () => {
    const result = await provider.getTemplate('non-existent');
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain('not found');
    }
  });

  it('should list templates with pagination', async () => {
    // Create 15 templates
    for (let i = 0; i < 15; i++) {
      await provider.createTemplate({
        name: `Template ${i}`,
        subject: 'Subject',
        html: '<h1>Content</h1>',
      });
    }

    // Get first page
    const page1 = await provider.listTemplates({ pageSize: 10 });
    expect(page1.success).toBe(true);
    if (page1.success) {
      expect(page1.templates.length).toBe(10);
      expect(page1.nextPageToken).toBeDefined();
    }

    // Get second page
    if (page1.success && page1.nextPageToken) {
      const page2 = await provider.listTemplates({
        pageSize: 10,
        pageToken: page1.nextPageToken,
      });
      expect(page2.success).toBe(true);
      if (page2.success) {
        expect(page2.templates.length).toBe(5);
        expect(page2.nextPageToken).toBeUndefined();
      }
    }
  });

  it('should update template', async () => {
    const template: EmailTemplate = {
      name: 'Update Test',
      subject: 'Original Subject',
      html: '<h1>Original</h1>',
    };

    const createResult = await provider.createTemplate(template);
    if (!createResult.success) return;

    const updateResult = await provider.updateTemplate(createResult.templateId, {
      ...template,
      subject: 'Updated Subject',
    });
    expect(updateResult.success).toBe(true);

    const getResult = await provider.getTemplate(createResult.templateId);
    if (getResult.success) {
      expect(getResult.template.subject).toBe('Updated Subject');
    }
  });

  it('should delete template', async () => {
    const template: EmailTemplate = {
      name: 'Delete Test',
      subject: 'Subject',
      html: '<h1>Content</h1>',
    };

    const createResult = await provider.createTemplate(template);
    if (!createResult.success) return;

    const deleteResult = await provider.deleteTemplate(createResult.templateId);
    expect(deleteResult.success).toBe(true);

    const getResult = await provider.getTemplate(createResult.templateId);
    expect(getResult.success).toBe(false);
  });
});

describe('Provider Configuration', () => {
  it('SendGridProvider should throw ConfigurationError without apiKey', () => {
    expect(() => new SendGridProvider({ apiKey: '' })).toThrow(ConfigurationError);
    expect(() => new SendGridProvider({ apiKey: '' })).toThrow('API key is required');
  });

  it('SendGridProvider should initialize with valid config', () => {
    const provider = new SendGridProvider({ apiKey: 'SG.test' });
    expect(provider.name).toBe('SendGrid');
  });

  it('KlaviyoProvider should throw ConfigurationError without apiKey', () => {
    expect(() => new KlaviyoProvider({ apiKey: '' })).toThrow(ConfigurationError);
    expect(() => new KlaviyoProvider({ apiKey: '' })).toThrow('API key is required');
  });

  it('KlaviyoProvider should initialize with valid config', () => {
    const provider = new KlaviyoProvider({ apiKey: 'pk_test' });
    expect(provider.name).toBe('Klaviyo');
  });

  it('MailchimpProvider should throw ConfigurationError without apiKey', () => {
    expect(() => new MailchimpProvider({ apiKey: '' })).toThrow(ConfigurationError);
    expect(() => new MailchimpProvider({ apiKey: '' })).toThrow('API key is required');
  });

  it('MailchimpProvider should throw ConfigurationError without data center', () => {
    // API key without data center suffix and no dataCenter provided
    expect(() => new MailchimpProvider({ apiKey: 'nodashkey' })).toThrow(ConfigurationError);
    expect(() => new MailchimpProvider({ apiKey: 'nodashkey' })).toThrow('Could not extract data center');
  });

  it('MailchimpProvider should initialize with API key containing data center', () => {
    const provider = new MailchimpProvider({ apiKey: 'abc123-us21' });
    expect(provider.name).toBe('Mailchimp');
  });

  it('MailchimpProvider should initialize with explicit data center', () => {
    const provider = new MailchimpProvider({
      apiKey: 'abc123',
      dataCenter: 'us21',
    });
    expect(provider.name).toBe('Mailchimp');
  });

  it('MandrillProvider should throw ConfigurationError without apiKey', () => {
    expect(() => new MandrillProvider({ apiKey: '' })).toThrow(ConfigurationError);
  });

  it('MandrillProvider should initialize with valid config', () => {
    const provider = new MandrillProvider({ apiKey: 'mandrill-test' });
    expect(provider.name).toBe('Mandrill');
  });

  it('BrevoProvider should throw ConfigurationError without apiKey', () => {
    expect(() => new BrevoProvider({
      apiKey: '',
      sender: { name: 'Test', email: 'test@test.com' },
    })).toThrow(ConfigurationError);
  });

  it('BrevoProvider should throw ConfigurationError without sender', () => {
    expect(() => new BrevoProvider({
      apiKey: 'brevo-test',
      sender: { name: '', email: '' },
    })).toThrow(ConfigurationError);
    expect(() => new BrevoProvider({
      apiKey: 'brevo-test',
      sender: { name: '', email: '' },
    })).toThrow('Sender name and email are required');
  });

  it('BrevoProvider should initialize with valid config', () => {
    const provider = new BrevoProvider({
      apiKey: 'brevo-test',
      sender: { name: 'Test', email: 'test@test.com' },
    });
    expect(provider.name).toBe('Brevo');
  });

  it('AmazonSESProvider should throw ConfigurationError without credentials', () => {
    expect(() => new AmazonSESProvider({
      accessKeyId: '',
      secretAccessKey: 'secret',
      region: 'us-east-1',
    })).toThrow(ConfigurationError);

    expect(() => new AmazonSESProvider({
      accessKeyId: 'key',
      secretAccessKey: '',
      region: 'us-east-1',
    })).toThrow(ConfigurationError);

    expect(() => new AmazonSESProvider({
      accessKeyId: 'key',
      secretAccessKey: 'secret',
      region: '',
    })).toThrow(ConfigurationError);
  });

  it('AmazonSESProvider should initialize with valid config', () => {
    const provider = new AmazonSESProvider({
      accessKeyId: 'AKIATEST',
      secretAccessKey: 'secret',
      region: 'us-east-1',
    });
    expect(provider.name).toBe('AmazonSES');
  });
});
