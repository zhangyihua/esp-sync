import { BaseProvider } from '../core/BaseProvider.js';
import type { EmailTemplate, SyncResult, ProviderConfig } from '../types/index.js';

export class SendGridProvider extends BaseProvider {
  public readonly name = 'SendGrid';
  private apiKey: string;

  constructor(config: ProviderConfig) {
    super();
    if (!config.apiKey) {
      throw new Error('SendGrid API Key is required');
    }
    this.apiKey = config.apiKey;
  }

  public async syncTemplate(template: EmailTemplate): Promise<SyncResult> {
    try {
      this.validateTemplate(template);

      // In a real implementation, you would use @sendgrid/mail or similar
      // console.log(`Syncing to SendGrid with API Key: ${this.apiKey.substring(0, 4)}...`);
      
      const response = await this.mockSendGridApiCall(template);

      return this.createSuccessResult(response.id, {
        version: response.version,
      });
    } catch (error) {
      return this.createErrorResult(error as Error);
    }
  }

  private async mockSendGridApiCall(template: EmailTemplate) {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 150));
    
    return {
      id: `sg-${Math.random().toString(36).substring(7)}`,
      version: '1.0.0',
    };
  }
}
