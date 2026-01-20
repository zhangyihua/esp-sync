import type {
  EmailTemplate,
  SyncResult,
  TemplateResult,
  TemplateListResult,
  DeleteResult,
  ListOptions,
} from '../types/index.js';

/**
 * Interface for Email Service Provider implementations
 * Supports full CRUD operations on email templates
 */
export interface IESPProvider {
  /** Provider name identifier */
  readonly name: string;

  // Create
  createTemplate(template: EmailTemplate): Promise<SyncResult>;

  // Read
  getTemplate(templateId: string): Promise<TemplateResult>;
  listTemplates(options?: ListOptions): Promise<TemplateListResult>;

  // Update
  updateTemplate(templateId: string, template: EmailTemplate): Promise<SyncResult>;

  // Delete
  deleteTemplate(templateId: string): Promise<DeleteResult>;

  /**
   * Legacy method for backwards compatibility
   * @deprecated Use createTemplate instead
   */
  syncTemplate(template: EmailTemplate): Promise<SyncResult>;
}
