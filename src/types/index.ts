export interface EmailTemplate {
  id?: string;
  name: string;
  subject: string;
  html: string;
  text?: string;
  metadata?: Record<string, any>;
}

export interface SyncResult {
  success: boolean;
  provider: string;
  templateId?: string;
  error?: string;
  details?: any;
}

export interface ProviderConfig {
  apiKey: string;
  [key: string]: any;
}
