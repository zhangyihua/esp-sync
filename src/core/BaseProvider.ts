import type {
  EmailTemplate,
  SyncResult,
  SyncSuccess,
  SyncFailure,
  TemplateResult,
  TemplateListResult,
  DeleteResult,
  ListOptions,
} from '../types/index.js';
import type { IESPProvider } from './IESPProvider.js';

/**
 * Abstract base class for ESP providers
 * Provides common utilities for creating result objects
 */
export abstract class BaseProvider implements IESPProvider {
  public abstract readonly name: string;

  // Abstract CRUD methods to be implemented by providers
  public abstract createTemplate(template: EmailTemplate): Promise<SyncResult>;
  public abstract getTemplate(templateId: string): Promise<TemplateResult>;
  public abstract listTemplates(options?: ListOptions): Promise<TemplateListResult>;
  public abstract updateTemplate(templateId: string, template: EmailTemplate): Promise<SyncResult>;
  public abstract deleteTemplate(templateId: string): Promise<DeleteResult>;

  /**
   * Legacy sync method - delegates to createTemplate
   * @deprecated Use createTemplate instead
   */
  public syncTemplate(template: EmailTemplate): Promise<SyncResult> {
    return this.createTemplate(template);
  }

  /**
   * Create a success result object
   */
  protected createSuccessResult(templateId: string, details?: unknown): SyncSuccess {
    return {
      success: true,
      provider: this.name,
      templateId,
      details,
    };
  }

  /**
   * Create an error result object
   */
  protected createErrorResult(error: string | Error): SyncFailure {
    return {
      success: false,
      provider: this.name,
      error: error instanceof Error ? error.message : error,
    };
  }
}
