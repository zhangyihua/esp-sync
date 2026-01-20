import { BaseProvider } from '../core/BaseProvider.js';
import type {
  EmailTemplate,
  SyncResult,
  TemplateResult,
  TemplateListResult,
  DeleteResult,
  ListOptions,
  MandrillConfig,
  RetryConfig,
} from '../types/index.js';
import { httpPost } from '../utils/http.js';
import { ConfigurationError } from '../errors/index.js';

const MANDRILL_API_BASE = 'https://mandrillapp.com/api/1.0';

interface MandrillTemplate {
  slug: string;
  name: string;
  labels: string[];
  code: string;
  subject: string;
  from_email: string;
  from_name: string;
  text: string;
  publish_name: string;
  publish_code: string;
  publish_subject: string;
  publish_from_email: string;
  publish_from_name: string;
  publish_text: string;
  published_at: string;
  created_at: string;
  updated_at: string;
}

interface MandrillAddRequest {
  key: string;
  name: string;
  from_email?: string;
  from_name?: string;
  subject: string;
  code: string;
  text?: string;
  publish: boolean;
  labels?: string[];
}

interface MandrillInfoRequest {
  key: string;
  name: string;
}

interface MandrillListRequest {
  key: string;
  label?: string;
}

interface MandrillDeleteRequest {
  key: string;
  name: string;
}

/**
 * Mandrill (Mailchimp Transactional) Email Template Provider
 * Uses Mandrill's Template API
 */
export class MandrillProvider extends BaseProvider {
  public readonly name = 'Mandrill';
  private readonly apiKey: string;
  private readonly fromEmail: string | undefined;
  private readonly fromName: string | undefined;
  private readonly autoPublish: boolean;
  private readonly labels: string[];
  private readonly retryConfig: RetryConfig | undefined;

  constructor(config: MandrillConfig) {
    super();
    if (!config.apiKey) {
      throw new ConfigurationError('Mandrill', 'API key is required');
    }
    this.apiKey = config.apiKey;
    this.fromEmail = config.fromEmail;
    this.fromName = config.fromName;
    this.autoPublish = config.autoPublish ?? true;
    this.labels = config.labels ?? [];
    this.retryConfig = config.retry;
  }

  public async createTemplate(template: EmailTemplate): Promise<SyncResult> {
    try {
      const request: MandrillAddRequest = {
        key: this.apiKey,
        name: template.name,
        subject: template.subject,
        code: template.html,
        publish: this.autoPublish,
      };

      if (this.fromEmail !== undefined) {
        request.from_email = this.fromEmail;
      }
      if (this.fromName !== undefined) {
        request.from_name = this.fromName;
      }
      if (template.text !== undefined) {
        request.text = template.text;
      }
      if (this.labels.length > 0) {
        request.labels = this.labels;
      }

      const response = await httpPost<MandrillTemplate>(
        this.name,
        `${MANDRILL_API_BASE}/templates/add.json`,
        request,
        {},
        this.retryConfig
      );

      // Mandrill uses slug as the identifier
      return this.createSuccessResult(response.data.slug, {
        name: response.data.name,
        createdAt: response.data.created_at,
        publishedAt: response.data.published_at,
      });
    } catch (error) {
      return this.createErrorResult(error as Error);
    }
  }

  public async getTemplate(templateId: string): Promise<TemplateResult> {
    try {
      const request: MandrillInfoRequest = {
        key: this.apiKey,
        name: templateId, // templateId is the slug/name in Mandrill
      };

      const response = await httpPost<MandrillTemplate>(
        this.name,
        `${MANDRILL_API_BASE}/templates/info.json`,
        request,
        {},
        this.retryConfig
      );

      const data = response.data;

      const result: TemplateResult = {
        success: true,
        template: {
          id: data.slug,
          name: data.name,
          subject: data.publish_subject || data.subject,
          html: data.publish_code || data.code,
          metadata: {
            fromEmail: data.from_email,
            fromName: data.from_name,
            labels: data.labels,
            createdAt: data.created_at,
            updatedAt: data.updated_at,
            publishedAt: data.published_at,
          },
        },
      };

      const text = data.publish_text || data.text;
      if (text) {
        result.template.text = text;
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
      const request: MandrillListRequest = {
        key: this.apiKey,
      };

      const response = await httpPost<MandrillTemplate[]>(
        this.name,
        `${MANDRILL_API_BASE}/templates/list.json`,
        request,
        {},
        this.retryConfig
      );

      // Mandrill doesn't support pagination, so we manually slice
      const pageSize = options?.pageSize ?? 50;
      const offset = options?.pageToken ? parseInt(options.pageToken, 10) : 0;
      const templates = response.data.slice(offset, offset + pageSize);
      const hasMore = offset + pageSize < response.data.length;

      const result: TemplateListResult = {
        success: true,
        templates: templates.map((t) => ({
          id: t.slug,
          name: t.name,
        })),
      };

      if (hasMore) {
        result.nextPageToken = String(offset + pageSize);
      }

      return result;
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
      const request: MandrillAddRequest = {
        key: this.apiKey,
        name: templateId,
        subject: template.subject,
        code: template.html,
        publish: this.autoPublish,
      };

      if (this.fromEmail !== undefined) {
        request.from_email = this.fromEmail;
      }
      if (this.fromName !== undefined) {
        request.from_name = this.fromName;
      }
      if (template.text !== undefined) {
        request.text = template.text;
      }
      if (this.labels.length > 0) {
        request.labels = this.labels;
      }

      const response = await httpPost<MandrillTemplate>(
        this.name,
        `${MANDRILL_API_BASE}/templates/update.json`,
        request,
        {},
        this.retryConfig
      );

      return this.createSuccessResult(response.data.slug, {
        updatedAt: response.data.updated_at,
        publishedAt: response.data.published_at,
      });
    } catch (error) {
      return this.createErrorResult(error as Error);
    }
  }

  public async deleteTemplate(templateId: string): Promise<DeleteResult> {
    try {
      const request: MandrillDeleteRequest = {
        key: this.apiKey,
        name: templateId,
      };

      await httpPost<MandrillTemplate>(
        this.name,
        `${MANDRILL_API_BASE}/templates/delete.json`,
        request,
        {},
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

  /**
   * Publish a template (Mandrill-specific)
   */
  public async publishTemplate(templateId: string): Promise<SyncResult> {
    try {
      const request = {
        key: this.apiKey,
        name: templateId,
      };

      const response = await httpPost<MandrillTemplate>(
        this.name,
        `${MANDRILL_API_BASE}/templates/publish.json`,
        request,
        {},
        this.retryConfig
      );

      return this.createSuccessResult(response.data.slug, {
        publishedAt: response.data.published_at,
      });
    } catch (error) {
      return this.createErrorResult(error as Error);
    }
  }
}
