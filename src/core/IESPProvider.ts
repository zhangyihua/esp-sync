import type { EmailTemplate, SyncResult } from '../types/index.js';

export interface IESPProvider {
  readonly name: string;
  syncTemplate(template: EmailTemplate): Promise<SyncResult>;
}
