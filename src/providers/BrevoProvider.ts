import { BaseProvider } from '../core/BaseProvider.js';
import type {
  EmailTemplate,
  SyncResult,
  TemplateResult,
  TemplateListResult,
  DeleteResult,
  ListOptions,
  BrevoConfig,
  RetryConfig,
} from '../types/index.js';
import { httpGet, httpPost, httpRequest, httpDelete } from '../utils/http.js';
import { ConfigurationError } from '../errors/index.js';

const BREVO_API_BASE = 'https://api.brevo.com/v3';

interface BrevoSender {
  name: string;
  email: string;
  id?: number;
}

interface BrevoTemplate {
  id: number;
  name: string;
  subject: string;
  isActive: boolean;
  testSent: boolean;
  sender: BrevoSender;
  replyTo: string;
  toField: string;
  tag: string;
  htmlContent: string;
  createdAt: string;
  modifiedAt: string;
}

interface BrevoCreateRequest {
  sender: BrevoSender;
  templateName: string;
  htmlContent: string;
  subject: string;
  replyTo?: string;
  isActive?: boolean;
}

interface BrevoCreateResponse {
  id: number;
}

interface BrevoListResponse {
  count: number;
  templates: Array<{
    id: number;
    name: string;
    subject: string;
    isActive: boolean;
    testSent: boolean;
    sender: BrevoSender;
    replyTo: string;
    toField: string;
    tag: string;
    createdAt: string;
    modifiedAt: string;
  }>;
}

/**
 * Brevo (formerly Sendinblue) Email Template Provider
 * Uses Brevo's SMTP Templates API
 */
export class BrevoProvider extends BaseProvider {
  public readonly name = 'Brevo';
  private readonly apiKey: string;
  private readonly sender: { name: string; email: string };
  private readonly replyTo: string | undefined;
  private readonly isActive: boolean;
  private readonly retryConfig: RetryConfig | undefined;

  constructor(config: BrevoConfig) {
    super();
    if (!config.apiKey) {
      throw new ConfigurationError('Brevo', 'API key is required');
    }
    if (!config.sender?.name || !config.sender?.email) {
      throw new ConfigurationError(
        'Brevo',
        'Sender name and email are required'
      );
    }
    this.apiKey = config.apiKey;
    this.sender = config.sender;
    this.replyTo = config.replyTo;
    this.isActive = config.isActive ?? true;
    this.retryConfig = config.retry;
  }

  private getHeaders(): Record<string, string> {
    return {
      'api-key': this.apiKey,
    };
  }

  public async createTemplate(template: EmailTemplate): Promise<SyncResult> {
    try {
      const request: BrevoCreateRequest = {
        sender: this.sender,
        templateName: template.name,
        htmlContent: template.html,
        subject: template.subject,
        isActive: this.isActive,
      };

      if (this.replyTo !== undefined) {
        request.replyTo = this.replyTo;
      }

      const response = await httpPost<BrevoCreateResponse>(
        this.name,
        `${BREVO_API_BASE}/smtp/templates`,
        request,
        this.getHeaders(),
        this.retryConfig
      );

      return this.createSuccessResult(String(response.data.id), {
        isActive: this.isActive,
      });
    } catch (error) {
      return this.createErrorResult(error as Error);
    }
  }

  public async getTemplate(templateId: string): Promise<TemplateResult> {
    try {
      const response = await httpGet<BrevoTemplate>(
        this.name,
        `${BREVO_API_BASE}/smtp/templates/${templateId}`,
        this.getHeaders(),
        this.retryConfig
      );

      const data = response.data;

      return {
        success: true,
        template: {
          id: String(data.id),
          name: data.name,
          subject: data.subject,
          html: data.htmlContent,
          metadata: {
            sender: data.sender,
            replyTo: data.replyTo,
            isActive: data.isActive,
            createdAt: data.createdAt,
            modifiedAt: data.modifiedAt,
          },
        },
      };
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
        templateStatus: 'true', // Include active templates
      });

      if (options?.pageSize) {
        params.set('limit', String(options.pageSize));
      }
      if (options?.pageToken) {
        params.set('offset', options.pageToken);
      }

      const response = await httpGet<BrevoListResponse>(
        this.name,
        `${BREVO_API_BASE}/smtp/templates?${params.toString()}`,
        this.getHeaders(),
        this.retryConfig
      );

      const offset = options?.pageToken ? parseInt(options.pageToken, 10) : 0;
      const pageSize = options?.pageSize ?? 50;
      const hasMore = offset + pageSize < response.data.count;

      const result: TemplateListResult = {
        success: true,
        templates: response.data.templates.map((t) => ({
          id: String(t.id),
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
      const request: BrevoCreateRequest = {
        sender: this.sender,
        templateName: template.name,
        htmlContent: template.html,
        subject: template.subject,
        isActive: this.isActive,
      };

      if (this.replyTo !== undefined) {
        request.replyTo = this.replyTo;
      }

      // Brevo uses PUT for updates
      await httpRequest<void>(
        this.name,
        `${BREVO_API_BASE}/smtp/templates/${templateId}`,
        {
          method: 'PUT',
          headers: this.getHeaders(),
          body: request,
        },
        this.retryConfig
      );

      return this.createSuccessResult(templateId, {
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
        `${BREVO_API_BASE}/smtp/templates/${templateId}`,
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
