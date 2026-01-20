import { BaseProvider } from '../core/BaseProvider.js';
import type { EmailTemplate, SyncResult } from '../types/index.js';

export class MockProvider extends BaseProvider {
  public readonly name = 'MockProvider';

  public async syncTemplate(template: EmailTemplate): Promise<SyncResult> {
    try {
      this.validateTemplate(template);
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 100));
      
      if (template.metadata?.shouldFail) {
        throw new Error('Simulated sync failure');
      }

      return this.createSuccessResult(`mock-${Date.now()}`, {
        syncedAt: new Date().toISOString(),
      });
    } catch (error) {
      return this.createErrorResult(error as Error);
    }
  }
}
