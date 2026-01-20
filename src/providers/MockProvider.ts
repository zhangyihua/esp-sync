import { BaseProvider } from '../core/BaseProvider.js';
import type {
  EmailTemplate,
  SyncResult,
  TemplateResult,
  TemplateListResult,
  DeleteResult,
  ListOptions,
} from '../types/index.js';

interface StoredTemplate extends EmailTemplate {
  id: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Mock provider for testing purposes
 * Stores templates in memory
 */
export class MockProvider extends BaseProvider {
  public readonly name = 'MockProvider';
  private templates: Map<string, StoredTemplate> = new Map();
  private idCounter = 1;

  public async createTemplate(template: EmailTemplate): Promise<SyncResult> {
    // Simulate API delay
    await this.delay(50);

    // Check for simulated failure
    if (template.metadata?.shouldFail) {
      return this.createErrorResult('Simulated sync failure');
    }

    const id = template.id ?? `mock-${this.idCounter++}`;
    const now = new Date().toISOString();

    const stored: StoredTemplate = {
      ...template,
      id,
      createdAt: now,
      updatedAt: now,
    };

    this.templates.set(id, stored);

    return this.createSuccessResult(id, {
      syncedAt: now,
    });
  }

  public async getTemplate(templateId: string): Promise<TemplateResult> {
    await this.delay(30);

    const template = this.templates.get(templateId);
    if (!template) {
      return {
        success: false,
        error: `Template '${templateId}' not found`,
      };
    }

    const result: TemplateResult = {
      success: true,
      template: {
        id: template.id,
        name: template.name,
        subject: template.subject,
        html: template.html,
      },
    };

    // Only add optional properties if they have values
    if (template.text !== undefined) {
      result.template.text = template.text;
    }
    if (template.metadata !== undefined) {
      result.template.metadata = template.metadata;
    }

    return result;
  }

  public async listTemplates(options?: ListOptions): Promise<TemplateListResult> {
    await this.delay(30);

    const allTemplates = Array.from(this.templates.values());
    const pageSize = options?.pageSize ?? 10;
    const startIndex = options?.pageToken ? parseInt(options.pageToken, 10) : 0;

    const paged = allTemplates.slice(startIndex, startIndex + pageSize);
    const hasMore = startIndex + pageSize < allTemplates.length;

    const result: TemplateListResult = {
      success: true,
      templates: paged.map((t) => ({ id: t.id, name: t.name })),
    };

    if (hasMore) {
      result.nextPageToken = String(startIndex + pageSize);
    }

    return result;
  }

  public async updateTemplate(
    templateId: string,
    template: EmailTemplate
  ): Promise<SyncResult> {
    await this.delay(50);

    const existing = this.templates.get(templateId);
    if (!existing) {
      return this.createErrorResult(`Template '${templateId}' not found`);
    }

    if (template.metadata?.shouldFail) {
      return this.createErrorResult('Simulated update failure');
    }

    const updated: StoredTemplate = {
      ...existing,
      ...template,
      id: templateId,
      updatedAt: new Date().toISOString(),
    };

    this.templates.set(templateId, updated);

    return this.createSuccessResult(templateId, {
      updatedAt: updated.updatedAt,
    });
  }

  public async deleteTemplate(templateId: string): Promise<DeleteResult> {
    await this.delay(30);

    if (!this.templates.has(templateId)) {
      return {
        success: false,
        error: `Template '${templateId}' not found`,
      };
    }

    this.templates.delete(templateId);

    return { success: true };
  }

  /**
   * Clear all stored templates (for testing)
   */
  public clear(): void {
    this.templates.clear();
    this.idCounter = 1;
  }

  /**
   * Get template count (for testing)
   */
  public getTemplateCount(): number {
    return this.templates.size;
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
