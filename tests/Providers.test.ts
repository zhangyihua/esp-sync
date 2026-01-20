import { describe, it, expect } from '@jest/globals';
import { TemplateValidator } from '../src/core/TemplateValidator.js';
import { SendGridProvider } from '../src/providers/SendGridProvider.js';
import type { EmailTemplate } from '../src/types/index.js';

describe('TemplateValidator', () => {
  it('should throw error if name is missing', () => {
    const template: any = { subject: 'S', html: 'H' };
    expect(() => TemplateValidator.validate(template)).toThrow('Template name is required');
  });

  it('should throw error if subject is missing', () => {
    const template: any = { name: 'N', html: 'H' };
    expect(() => TemplateValidator.validate(template)).toThrow('Template subject is required');
  });

  it('should throw error if html is missing', () => {
    const template: any = { name: 'N', subject: 'S' };
    expect(() => TemplateValidator.validate(template)).toThrow('Template HTML content is required');
  });

  it('should throw error if html is not valid HTML', () => {
    const template: EmailTemplate = { name: 'N', subject: 'S', html: 'Plain text' };
    expect(() => TemplateValidator.validate(template)).toThrow('Template HTML content seems invalid');
  });
});

describe('SendGridProvider', () => {
  it('should initialize correctly with config', () => {
    const provider = new SendGridProvider({ apiKey: 'SG.test' });
    expect(provider.name).toBe('SendGrid');
  });

  it('should throw error if apiKey is missing', () => {
    expect(() => new SendGridProvider({} as any)).toThrow('SendGrid API Key is required');
  });

  it('should sync successfully', async () => {
    const provider = new SendGridProvider({ apiKey: 'SG.test' });
    const template: EmailTemplate = {
      name: 'Test',
      subject: 'Subject',
      html: '<h1>Content</h1>'
    };

    const result = await provider.syncTemplate(template);
    expect(result.success).toBe(true);
    expect(result.templateId).toMatch(/^sg-/);
  });
});
