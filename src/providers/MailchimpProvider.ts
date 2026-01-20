import { BaseProvider } from '../core/BaseProvider.js';
import type {
  EmailTemplate,
  SyncResult,
  TemplateResult,
  TemplateListResult,
  DeleteResult,
  ListOptions,
  MailchimpConfig,
  RetryConfig,
} from '../types/index.js';
import { httpGet, httpPost, httpPatch, httpDelete } from '../utils/http.js';
import { ConfigurationError } from '../errors/index.js';

// Mailchimp API uses data center in the URL
// API key format: {key}-{dc} (e.g., "abc123-us21")

interface MailchimpTemplate {
  id: string;
  type: string;
  name: string;
  drag_and_drop: boolean;
  responsive: boolean;
  category: string;
  date_created: string;
  date_edited: string;
  created_by: string;
  edited_by: string;
  active: boolean;
  folder_id: string;
  thumbnail: string;
  share_url: string;
  content_type: string;
  _links: Array<{ rel: string; href: string; method: string }>;
}

interface MailchimpTemplateContent {
  html: string;
  plain_text?: string;
}

interface MailchimpCreateRequest {
  name: string;
  html: string;
  folder_id?: string;
}

interface MailchimpListResponse {
  templates: MailchimpTemplate[];
  total_items: number;
  _links: Array<{ rel: string; href: string; method: string }>;
}

/**
 * Mailchimp Marketing Email Template Provider
 * Uses Mailchimp's Marketing API v3 for campaign templates
 *
 * Note: This is for marketing email templates, not transactional emails.
 * For transactional emails, use MandrillProvider instead.
 */
export class MailchimpProvider extends BaseProvider {
  public readonly name = 'Mailchimp';
  private readonly apiKey: string;
  private readonly dataCenter: string;
  private readonly folderId: string | undefined;
  private readonly retryConfig: RetryConfig | undefined;
  private readonly baseUrl: string;

  constructor(config: MailchimpConfig) {
    super();
    if (!config.apiKey) {
      throw new ConfigurationError('Mailchimp', 'API key is required');
    }

    this.apiKey = config.apiKey;
    this.folderId = config.folderId;
    this.retryConfig = config.retry;

    // Extract data center from API key or use provided one
    // API key format: {key}-{dc}
    if (config.dataCenter) {
      this.dataCenter = config.dataCenter;
    } else {
      const parts = config.apiKey.split('-');
      if (parts.length < 2 || !parts[parts.length - 1]) {
        throw new ConfigurationError(
          'Mailchimp',
          'Could not extract data center from API key. Please provide dataCenter in config or use API key format: {key}-{dc}'
        );
      }
      this.dataCenter = parts[parts.length - 1]!;
    }

    this.baseUrl = `https://${this.dataCenter}.api.mailchimp.com/3.0`;
  }

  private getHeaders(): Record<string, string> {
    // Mailchimp uses Basic Auth with "anystring" as username and API key as password
    // Use btoa for base64 encoding (available in Node.js 16+ and browsers)
    const credentials = btoa(`anystring:${this.apiKey}`);
    return {
      Authorization: `Basic ${credentials}`,
    };
  }

  public async createTemplate(template: EmailTemplate): Promise<SyncResult> {
    try {
      const request: MailchimpCreateRequest = {
        name: template.name,
        html: template.html,
      };

      if (this.folderId !== undefined) {
        request.folder_id = this.folderId;
      }

      const response = await httpPost<MailchimpTemplate>(
        this.name,
        `${this.baseUrl}/templates`,
        request,
        this.getHeaders(),
        this.retryConfig
      );

      return this.createSuccessResult(response.data.id, {
        name: response.data.name,
        dateCreated: response.data.date_created,
        type: response.data.type,
      });
    } catch (error) {
      return this.createErrorResult(error as Error);
    }
  }

  public async getTemplate(templateId: string): Promise<TemplateResult> {
    try {
      // Get template metadata
      const templateResponse = await httpGet<MailchimpTemplate>(
        this.name,
        `${this.baseUrl}/templates/${templateId}`,
        this.getHeaders(),
        this.retryConfig
      );

      // Get template content (HTML)
      const contentResponse = await httpGet<MailchimpTemplateContent>(
        this.name,
        `${this.baseUrl}/templates/${templateId}/default-content`,
        this.getHeaders(),
        this.retryConfig
      );

      const data = templateResponse.data;
      const content = contentResponse.data;

      const result: TemplateResult = {
        success: true,
        template: {
          id: data.id,
          name: data.name,
          subject: '', // Mailchimp templates don't have subject at template level
          html: content.html,
          metadata: {
            type: data.type,
            category: data.category,
            dateCreated: data.date_created,
            dateEdited: data.date_edited,
            folderId: data.folder_id,
            active: data.active,
            thumbnail: data.thumbnail,
          },
        },
      };

      if (content.plain_text) {
        result.template.text = content.plain_text;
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
      const params = new URLSearchParams();

      if (options?.pageSize) {
        params.set('count', String(options.pageSize));
      }
      if (options?.pageToken) {
        params.set('offset', options.pageToken);
      }

      const url = params.toString()
        ? `${this.baseUrl}/templates?${params.toString()}`
        : `${this.baseUrl}/templates`;

      const response = await httpGet<MailchimpListResponse>(
        this.name,
        url,
        this.getHeaders(),
        this.retryConfig
      );

      const offset = options?.pageToken ? parseInt(options.pageToken, 10) : 0;
      const pageSize = options?.pageSize ?? 10;
      const hasMore = offset + response.data.templates.length < response.data.total_items;

      const result: TemplateListResult = {
        success: true,
        templates: response.data.templates.map((t) => ({
          id: t.id,
          name: t.name,
        })),
      };

      if (hasMore) {
        result.nextPageToken = String(offset + response.data.templates.length);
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
      const request: Partial<MailchimpCreateRequest> = {
        name: template.name,
        html: template.html,
      };

      if (this.folderId !== undefined) {
        request.folder_id = this.folderId;
      }

      const response = await httpPatch<MailchimpTemplate>(
        this.name,
        `${this.baseUrl}/templates/${templateId}`,
        request,
        this.getHeaders(),
        this.retryConfig
      );

      return this.createSuccessResult(response.data.id, {
        dateEdited: response.data.date_edited,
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
        `${this.baseUrl}/templates/${templateId}`,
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
