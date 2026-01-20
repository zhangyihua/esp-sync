import type { EmailTemplate, SyncResult } from '../types/index.js';
import type { IESPProvider } from './IESPProvider.js';

export class ESPSync {
  private providers: Map<string, IESPProvider> = new Map();

  /**
   * Register a new ESP provider
   */
  public registerProvider(provider: IESPProvider): void {
    this.providers.set(provider.name, provider);
  }

  /**
   * Sync a template to a specific provider
   */
  public async syncToProvider(providerName: string, template: EmailTemplate): Promise<SyncResult> {
    const provider = this.providers.get(providerName);
    if (!provider) {
      return {
        success: false,
        provider: providerName,
        error: `Provider '${providerName}' not registered`,
      };
    }

    try {
      return await provider.syncTemplate(template);
    } catch (error) {
      return {
        success: false,
        provider: providerName,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Sync a template to all registered providers
   */
  public async syncToAll(template: EmailTemplate): Promise<SyncResult[]> {
    const results = await Promise.all(
      Array.from(this.providers.values()).map(provider => 
        this.syncToProvider(provider.name, template)
      )
    );
    return results;
  }

  /**
   * Get all registered provider names
   */
  public getRegisteredProviders(): string[] {
    return Array.from(this.providers.keys());
  }
}
