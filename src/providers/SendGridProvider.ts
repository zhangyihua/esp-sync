import { BaseProvider } from '../core/BaseProvider.js';
import type {
  EmailTemplate,
  SyncResult,
  TemplateResult,
  TemplateListResult,
  DeleteResult,
  ListOptions,
  SendGridConfig,
  RetryConfig,
} from '../types/index.js';
import { httpGet, httpPost, httpPatch, httpDelete } from '../utils/http.js';
import { ConfigurationError } from '../errors/index.js';

const SENDGRID_API_BASE = 'https://api.sendgrid.com/v3';

interface SendGridTemplate {
  id: string;
  name: string;
  generation: 'dynamic' | 'legacy';
  updated_at: string;
  versions?: SendGridVersion[];
}

interface SendGridVersion {
  id: string;
  template_id: string;
  active: 0 | 1;
  name: string;
  html_content?: string;
  plain_content?: string;
  subject?: string;
}

interface SendGridCreateResponse {
  id: string;
  name: string;
  generation: string;
  updated_at: string;
  versions: SendGridVersion[];
}

interface SendGridListResponse {
  result?: SendGridTemplate[];
  templates?: SendGridTemplate[];
  _metadata?: {
    count: number;
    self: string;
  };
}

/**
 * SendGrid Email Template Provider
 * Uses SendGrid's Template API v3
 */
export class SendGridProvider extends BaseProvider {
  public readonly name = 'SendGrid';
  private readonly apiKey: string;
  private readonly generation: 'dynamic' | 'legacy';
  private readonly retryConfig: RetryConfig | undefined;

  constructor(config: SendGridConfig) {
    super();
    if (!config.apiKey) {
      throw new ConfigurationError('SendGrid', 'API key is required');
    }
    this.apiKey = config.apiKey;
    this.generation = config.generation ?? 'dynamic';
    this.retryConfig = config.retry;
  }

  private getHeaders(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.apiKey}`,
    };
  }

  public async createTemplate(template: EmailTemplate): Promise<SyncResult> {
    try {
      // Step 1: Create template container
      const createResponse = await httpPost<SendGridCreateResponse>(
        this.name,
        `${SENDGRID_API_BASE}/templates`,
        {
          name: template.name,
          generation: this.generation,
        },
        this.getHeaders(),
        this.retryConfig
      );

      const templateId = createResponse.data.id;

      // Step 2: Create template version with content
      const versionResponse = await httpPost<SendGridVersion>(
        this.name,
        `${SENDGRID_API_BASE}/templates/${templateId}/versions`,
        {
          name: `v1`,
          subject: template.subject,
          html_content: template.html,
          plain_content: template.text ?? '',
          active: 1,
        },
        this.getHeaders(),
        this.retryConfig
      );

      return this.createSuccessResult(templateId, {
        versionId: versionResponse.data.id,
        generation: this.generation,
      });
    } catch (error) {
      return this.createErrorResult(error as Error);
    }
  }

  public async getTemplate(templateId: string): Promise<TemplateResult> {
    try {
      const response = await httpGet<SendGridTemplate>(
        this.name,
        `${SENDGRID_API_BASE}/templates/${templateId}`,
        this.getHeaders(),
        this.retryConfig
      );

      const template = response.data;
      const activeVersion = template.versions?.find((v) => v.active === 1);

      const result: TemplateResult = {
        success: true,
        template: {
          id: template.id,
          name: template.name,
          subject: activeVersion?.subject ?? '',
          html: activeVersion?.html_content ?? '',
          metadata: {
            generation: template.generation,
            updatedAt: template.updated_at,
            versionId: activeVersion?.id,
          },
        },
      };

      if (activeVersion?.plain_content) {
        result.template.text = activeVersion.plain_content;
      }

      return result;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  public async listTemplates(options?: ListOptions): Promise<TemplateListResult> {
    try {
      const params = new URLSearchParams({
        generations: this.generation,
        page_size: String(options?.pageSize ?? 50),
      });

      if (options?.pageToken) {
        params.set('page_token', options.pageToken);
      }

      const response = await httpGet<SendGridListResponse>(
        this.name,
        `${SENDGRID_API_BASE}/templates?${params.toString()}`,
        this.getHeaders(),
        this.retryConfig
      );

      // SendGrid uses either 'result' or 'templates' depending on API version
      const templates = response.data.result ?? response.data.templates ?? [];

      return {
        success: true,
        templates: templates.map((t) => ({
          id: t.id,
          name: t.name,
        })),
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  public async updateTemplate(
    templateId: string,
    template: EmailTemplate
  ): Promise<SyncResult> {
    try {
      // Step 1: Update template name if needed
      await httpPatch<SendGridTemplate>(
        this.name,
        `${SENDGRID_API_BASE}/templates/${templateId}`,
        { name: template.name },
        this.getHeaders(),
        this.retryConfig
      );

      // Step 2: Get current template to find active version
      const currentTemplate = await httpGet<SendGridTemplate>(
        this.name,
        `${SENDGRID_API_BASE}/templates/${templateId}`,
        this.getHeaders(),
        this.retryConfig
      );

      const activeVersion = currentTemplate.data.versions?.find(
        (v) => v.active === 1
      );

      let versionId: string;

      if (activeVersion) {
        // Update existing version
        const updateResponse = await httpPatch<SendGridVersion>(
          this.name,
          `${SENDGRID_API_BASE}/templates/${templateId}/versions/${activeVersion.id}`,
          {
            subject: template.subject,
            html_content: template.html,
            plain_content: template.text ?? '',
            active: 1,
          },
          this.getHeaders(),
          this.retryConfig
        );
        versionId = updateResponse.data.id;
      } else {
        // Create new version
        const createResponse = await httpPost<SendGridVersion>(
          this.name,
          `${SENDGRID_API_BASE}/templates/${templateId}/versions`,
          {
            name: `v${Date.now()}`,
            subject: template.subject,
            html_content: template.html,
            plain_content: template.text ?? '',
            active: 1,
          },
          this.getHeaders(),
          this.retryConfig
        );
        versionId = createResponse.data.id;
      }

      return this.createSuccessResult(templateId, {
        versionId,
        updated: true,
      });
    } catch (error) {
      return this.createErrorResult(error as Error);
    }
  }

  public async deleteTemplate(templateId: string): Promise<DeleteResult> {
    try {
      await httpDelete<void>(
        this.name,
        `${SENDGRID_API_BASE}/templates/${templateId}`,
        this.getHeaders(),
        this.retryConfig
      );

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}
