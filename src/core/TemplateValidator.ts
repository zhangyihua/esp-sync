import type { EmailTemplate } from '../types/index.js';
import { ValidationError } from '../errors/index.js';

export class TemplateValidator {
  /**
   * Validate an email template
   * @throws {ValidationError} if validation fails
   */
  public static validate(template: EmailTemplate): void {
    const errors: string[] = [];

    if (!template.name?.trim()) {
      errors.push('Template name is required');
    }

    if (!template.subject?.trim()) {
      errors.push('Template subject is required');
    }

    if (!template.html?.trim()) {
      errors.push('Template HTML content is required');
    }

    // Basic HTML validation (very naive)
    if (template.html && !template.html.includes('<')) {
      errors.push('Template HTML content seems invalid');
    }

    if (errors.length > 0) {
      throw new ValidationError(errors);
    }
  }
}
