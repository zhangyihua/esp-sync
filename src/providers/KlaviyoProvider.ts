import { BaseProvider } from '../core/BaseProvider.js';
import type {
  EmailTemplate,
  SyncResult,
  TemplateResult,
  TemplateListResult,
  DeleteResult,
  ListOptions,
  KlaviyoConfig,
  RetryConfig,
} from '../types/index.js';
import { httpGet, httpPost, httpPatch, httpDelete } from '../utils/http.js';
import { ConfigurationError } from '../errors/index.js';

const KLAVIYO_API_BASE = 'https://a.klaviyo.com/api';
const KLAVIYO_API_REVISION = '2024-10-15';

// Klaviyo uses JSON:API format
interface KlaviyoTemplateData {
  type: 'template';
  id: string;
  attributes: {
    name: string;
    editor_type: 'CODE' | 'SYSTEM_DRAGGABLE';
    html: string;
    text?: string;
    created?: string;
    updated?: string;
  };
}

interface KlaviyoCreateRequest {
  data: {
    type: 'template';
    attributes: {
      name: string;
      editor_type: 'CODE' | 'SYSTEM_DRAGGABLE';
      html: string;
      text?: string;
    };
  };
}

interface KlaviyoSingleResponse {
  data: KlaviyoTemplateData;
}

interface KlaviyoListResponse {
  data: KlaviyoTemplateData[];
  links?: {
    self: string;
    next?: string;
    prev?: string;
  };
}

/**
 * Klaviyo Email Template Provider
 * Uses Klaviyo's Template API with JSON:API format
 */
export class KlaviyoProvider extends BaseProvider {
  public readonly name = 'Klaviyo';
  private readonly apiKey: string;
  private readonly editorType: 'CODE' | 'SYSTEM_DRAGGABLE';
  private readonly retryConfig: RetryConfig | undefined;

  constructor(config: KlaviyoConfig) {
    super();
    if (!config.apiKey) {
      throw new ConfigurationError('Klaviyo', 'API key is required');
    }
    this.apiKey = config.apiKey;
    this.editorType = config.editorType ?? 'CODE';
    this.retryConfig = config.retry;
  }

  private getHeaders(): Record<string, string> {
    return {
      Authorization: `Klaviyo-API-Key ${this.apiKey}`,
      revision: KLAVIYO_API_REVISION,
    };
  }

  public async createTemplate(template: EmailTemplate): Promise<SyncResult> {
    try {
      const attributes: KlaviyoCreateRequest['data']['attributes'] = {
        name: template.name,
        editor_type: this.editorType,
        html: template.html,
      };

      if (template.text !== undefined) {
        attributes.text = template.text;
      }

      const requestBody: KlaviyoCreateRequest = {
        data: {
          type: 'template',
          attributes,
        },
      };

      const response = await httpPost<KlaviyoSingleResponse>(
        this.name,
        `${KLAVIYO_API_BASE}/templates`,
        requestBody,
        this.getHeaders(),
        this.retryConfig
      );

      return this.createSuccessResult(response.data.data.id, {
        editorType: response.data.data.attributes.editor_type,
        created: response.data.data.attributes.created,
      });
    } catch (error) {
      return this.createErrorResult(error as Error);
    }
  }

  public async getTemplate(templateId: string): Promise<TemplateResult> {
    try {
      const response = await httpGet<KlaviyoSingleResponse>(
        this.name,
        `${KLAVIYO_API_BASE}/templates/${templateId}`,
        this.getHeaders(),
        this.retryConfig
      );

      const data = response.data.data;

      const result: TemplateResult = {
        success: true,
        template: {
          id: data.id,
          name: data.attributes.name,
          subject: '', // Klaviyo templates don't have subject at template level
          html: data.attributes.html,
          metadata: {
            editorType: data.attributes.editor_type,
            created: data.attributes.created,
            updated: data.attributes.updated,
          },
        },
      };

      if (data.attributes.text) {
        result.template.text = data.attributes.text;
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
        params.set('page[size]', String(options.pageSize));
      }
      if (options?.pageToken) {
        params.set('page[cursor]', options.pageToken);
      }

      const url = params.toString()
        ? `${KLAVIYO_API_BASE}/templates?${params.toString()}`
        : `${KLAVIYO_API_BASE}/templates`;

      const response = await httpGet<KlaviyoListResponse>(
        this.name,
        url,
        this.getHeaders(),
        this.retryConfig
      );

      const result: TemplateListResult = {
        success: true,
        templates: response.data.data.map((t) => ({
          id: t.id,
          name: t.attributes.name,
        })),
      };

      // Extract cursor from next link if present
      if (response.data.links?.next) {
        const nextUrl = new URL(response.data.links.next);
        const cursor = nextUrl.searchParams.get('page[cursor]');
        if (cursor) {
          result.nextPageToken = cursor;
        }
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
      const attributes: { name: string; html: string; text?: string } = {
        name: template.name,
        html: template.html,
      };

      if (template.text !== undefined) {
        attributes.text = template.text;
      }

      const requestBody = {
        data: {
          type: 'template',
          id: templateId,
          attributes,
        },
      };

      const response = await httpPatch<KlaviyoSingleResponse>(
        this.name,
        `${KLAVIYO_API_BASE}/templates/${templateId}`,
        requestBody,
        this.getHeaders(),
        this.retryConfig
      );

      return this.createSuccessResult(response.data.data.id, {
        updated: response.data.data.attributes.updated,
      });
    } catch (error) {
      return this.createErrorResult(error as Error);
    }
  }

  public async deleteTemplate(templateId: string): Promise<DeleteResult> {
    try {
      await httpDelete<void>(
        this.name,
        `${KLAVIYO_API_BASE}/templates/${templateId}`,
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
