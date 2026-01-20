import { BaseProvider } from '../core/BaseProvider.js';
import type {
  EmailTemplate,
  SyncResult,
  TemplateResult,
  TemplateListResult,
  DeleteResult,
  ListOptions,
  AmazonSESConfig,
  RetryConfig,
} from '../types/index.js';
import { ConfigurationError } from '../errors/index.js';

// Types for AWS SDK responses
interface SESTemplateContent {
  Subject?: string;
  Html?: string;
  Text?: string;
}

interface SESGetTemplateResponse {
  TemplateName?: string;
  TemplateContent?: SESTemplateContent;
}

interface SESTemplateMetadata {
  TemplateName?: string;
  CreatedTimestamp?: Date;
}

interface SESListTemplatesResponse {
  TemplatesMetadata?: SESTemplateMetadata[];
  NextToken?: string;
}

// Type for the SES client
interface SESv2ClientType {
  send(command: unknown): Promise<unknown>;
}

/**
 * Amazon SES Email Template Provider
 * Uses AWS SDK v3 (optional peer dependency)
 *
 * Requires @aws-sdk/client-sesv2 to be installed:
 * npm install @aws-sdk/client-sesv2
 */
export class AmazonSESProvider extends BaseProvider {
  public readonly name = 'AmazonSES';
  private readonly config: AmazonSESConfig;
  private readonly retryConfig: RetryConfig | undefined;
  private client: SESv2ClientType | null = null;

  constructor(config: AmazonSESConfig) {
    super();
    if (!config.accessKeyId) {
      throw new ConfigurationError('AmazonSES', 'Access Key ID is required');
    }
    if (!config.secretAccessKey) {
      throw new ConfigurationError('AmazonSES', 'Secret Access Key is required');
    }
    if (!config.region) {
      throw new ConfigurationError('AmazonSES', 'Region is required');
    }
    this.config = config;
    this.retryConfig = config.retry;
  }

  /**
   * Lazy load AWS SDK to avoid requiring it as a hard dependency
   */
  private async getClient(): Promise<SESv2ClientType> {
    if (this.client) {
      return this.client;
    }

    try {
      // Dynamic import for optional peer dependency
      const { SESv2Client } = await import('@aws-sdk/client-sesv2');

      const credentials: {
        accessKeyId: string;
        secretAccessKey: string;
        sessionToken?: string;
      } = {
        accessKeyId: this.config.accessKeyId,
        secretAccessKey: this.config.secretAccessKey,
      };

      if (this.config.sessionToken !== undefined) {
        credentials.sessionToken = this.config.sessionToken;
      }

      this.client = new SESv2Client({
        region: this.config.region,
        credentials,
      }) as SESv2ClientType;

      return this.client;
    } catch {
      throw new ConfigurationError(
        'AmazonSES',
        'AWS SDK not installed. Please run: npm install @aws-sdk/client-sesv2'
      );
    }
  }

  public async createTemplate(template: EmailTemplate): Promise<SyncResult> {
    try {
      const client = await this.getClient();
      const { CreateEmailTemplateCommand } = await import(
        '@aws-sdk/client-sesv2'
      );

      const templateContent: SESTemplateContent = {
        Subject: template.subject,
        Html: template.html,
      };

      if (template.text !== undefined) {
        templateContent.Text = template.text;
      }

      const command = new CreateEmailTemplateCommand({
        TemplateName: template.name,
        TemplateContent: templateContent,
      });

      await client.send(command);

      return this.createSuccessResult(template.name, {
        region: this.config.region,
      });
    } catch (error) {
      return this.createErrorResult(error as Error);
    }
  }

  public async getTemplate(templateId: string): Promise<TemplateResult> {
    try {
      const client = await this.getClient();
      const { GetEmailTemplateCommand } = await import('@aws-sdk/client-sesv2');

      const command = new GetEmailTemplateCommand({
        TemplateName: templateId,
      });

      const response = (await client.send(command)) as SESGetTemplateResponse;

      if (!response.TemplateContent) {
        return {
          success: false,
          error: `Template '${templateId}' not found`,
        };
      }

      const result: TemplateResult = {
        success: true,
        template: {
          id: response.TemplateName ?? templateId,
          name: response.TemplateName ?? templateId,
          subject: response.TemplateContent.Subject ?? '',
          html: response.TemplateContent.Html ?? '',
          metadata: {
            region: this.config.region,
          },
        },
      };

      if (response.TemplateContent.Text) {
        result.template.text = response.TemplateContent.Text;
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
      const client = await this.getClient();
      const { ListEmailTemplatesCommand } = await import(
        '@aws-sdk/client-sesv2'
      );

      const command = new ListEmailTemplatesCommand({
        PageSize: options?.pageSize ?? 50,
        NextToken: options?.pageToken,
      });

      const response = (await client.send(command)) as SESListTemplatesResponse;

      const result: TemplateListResult = {
        success: true,
        templates: (response.TemplatesMetadata ?? []).map(
          (t: SESTemplateMetadata) => ({
            id: t.TemplateName ?? '',
            name: t.TemplateName ?? '',
          })
        ),
      };

      if (response.NextToken) {
        result.nextPageToken = response.NextToken;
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
      const client = await this.getClient();
      const { UpdateEmailTemplateCommand } = await import(
        '@aws-sdk/client-sesv2'
      );

      const templateContent: SESTemplateContent = {
        Subject: template.subject,
        Html: template.html,
      };

      if (template.text !== undefined) {
        templateContent.Text = template.text;
      }

      const command = new UpdateEmailTemplateCommand({
        TemplateName: templateId,
        TemplateContent: templateContent,
      });

      await client.send(command);

      return this.createSuccessResult(templateId, {
        updated: true,
        region: this.config.region,
      });
    } catch (error) {
      return this.createErrorResult(error as Error);
    }
  }

  public async deleteTemplate(templateId: string): Promise<DeleteResult> {
    try {
      const client = await this.getClient();
      const { DeleteEmailTemplateCommand } = await import(
        '@aws-sdk/client-sesv2'
      );

      const command = new DeleteEmailTemplateCommand({
        TemplateName: templateId,
      });

      await client.send(command);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}
