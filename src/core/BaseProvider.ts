import { TemplateValidator } from './TemplateValidator.js';
import type { EmailTemplate, SyncResult } from '../types/index.js';
import type { IESPProvider } from './IESPProvider.js';

export abstract class BaseProvider implements IESPProvider {
  public abstract readonly name: string;

  public abstract syncTemplate(template: EmailTemplate): Promise<SyncResult>;

  protected validateTemplate(template: EmailTemplate): void {
    TemplateValidator.validate(template);
  }

  protected createSuccessResult(templateId: string, details?: any): SyncResult {
    return {
      success: true,
      provider: this.name,
      templateId,
      details,
    };
  }

  protected createErrorResult(error: string | Error): SyncResult {
    return {
      success: false,
      provider: this.name,
      error: error instanceof Error ? error.message : error,
    };
  }
}
