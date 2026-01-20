import type {
  EmailTemplate,
  SyncResult,
  TemplateResult,
  TemplateListResult,
  DeleteResult,
  ListOptions,
} from '../types/index.js';
import type { IESPProvider } from './IESPProvider.js';
import { TemplateValidator } from './TemplateValidator.js';
import { ValidationError } from '../errors/index.js';

/**
 * Main orchestrator for ESP template synchronization
 * Manages provider registration and dispatches operations
 */
export class ESPSync {
  private providers: Map<string, IESPProvider> = new Map();

  /**
   * Register a new ESP provider
   */
  public registerProvider(provider: IESPProvider): void {
    this.providers.set(provider.name, provider);
  }

  /**
   * Unregister a provider by name
   * @returns true if provider was removed, false if not found
   */
  public unregisterProvider(name: string): boolean {
    return this.providers.delete(name);
  }

  /**
   * Check if a provider is registered
   */
  public hasProvider(name: string): boolean {
    return this.providers.has(name);
  }

  /**
   * Get a provider by name
   */
  public getProvider(name: string): IESPProvider | undefined {
    return this.providers.get(name);
  }

  /**
   * Get all registered provider names
   */
  public getRegisteredProviders(): string[] {
    return Array.from(this.providers.keys());
  }

  /**
   * Validate a template
   * @throws {ValidationError} if validation fails
   */
  private validateTemplate(template: EmailTemplate): void {
    TemplateValidator.validate(template);
  }

  /**
   * Create a template on a specific provider
   */
  public async createTemplate(
    providerName: string,
    template: EmailTemplate
  ): Promise<SyncResult> {
    const provider = this.providers.get(providerName);
    if (!provider) {
      return {
        success: false,
        provider: providerName,
        error: `Provider '${providerName}' not registered`,
      };
    }

    try {
      this.validateTemplate(template);
      return await provider.createTemplate(template);
    } catch (error) {
      if (error instanceof ValidationError) {
        return {
          success: false,
          provider: providerName,
          error: error.message,
        };
      }
      return {
        success: false,
        provider: providerName,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Get a template from a specific provider
   */
  public async getTemplate(
    providerName: string,
    templateId: string
  ): Promise<TemplateResult> {
    const provider = this.providers.get(providerName);
    if (!provider) {
      return {
        success: false,
        error: `Provider '${providerName}' not registered`,
      };
    }

    try {
      return await provider.getTemplate(templateId);
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * List templates from a specific provider
   */
  public async listTemplates(
    providerName: string,
    options?: ListOptions
  ): Promise<TemplateListResult> {
    const provider = this.providers.get(providerName);
    if (!provider) {
      return {
        success: false,
        error: `Provider '${providerName}' not registered`,
      };
    }

    try {
      return await provider.listTemplates(options);
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Update a template on a specific provider
   */
  public async updateTemplate(
    providerName: string,
    templateId: string,
    template: EmailTemplate
  ): Promise<SyncResult> {
    const provider = this.providers.get(providerName);
    if (!provider) {
      return {
        success: false,
        provider: providerName,
        error: `Provider '${providerName}' not registered`,
      };
    }

    try {
      this.validateTemplate(template);
      return await provider.updateTemplate(templateId, template);
    } catch (error) {
      if (error instanceof ValidationError) {
        return {
          success: false,
          provider: providerName,
          error: error.message,
        };
      }
      return {
        success: false,
        provider: providerName,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Delete a template from a specific provider
   */
  public async deleteTemplate(
    providerName: string,
    templateId: string
  ): Promise<DeleteResult> {
    const provider = this.providers.get(providerName);
    if (!provider) {
      return {
        success: false,
        error: `Provider '${providerName}' not registered`,
      };
    }

    try {
      return await provider.deleteTemplate(templateId);
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Sync a template to a specific provider
   * @deprecated Use createTemplate instead
   */
  public async syncToProvider(
    providerName: string,
    template: EmailTemplate
  ): Promise<SyncResult> {
    return this.createTemplate(providerName, template);
  }

  /**
   * Sync a template to all registered providers
   * @deprecated Use createTemplateToAll instead
   */
  public async syncToAll(template: EmailTemplate): Promise<SyncResult[]> {
    return this.createTemplateToAll(template);
  }

  /**
   * Create a template on all registered providers
   */
  public async createTemplateToAll(template: EmailTemplate): Promise<SyncResult[]> {
    const results = await Promise.all(
      Array.from(this.providers.values()).map((provider) =>
        this.createTemplate(provider.name, template)
      )
    );
    return results;
  }
}
