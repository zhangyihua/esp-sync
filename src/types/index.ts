// Email Template Types
export interface EmailTemplate {
  id?: string | undefined;
  name: string;
  subject: string;
  html: string;
  text?: string | undefined;
  metadata?: Record<string, unknown> | undefined;
}

// Discriminated Union for SyncResult - Type Safe
export type SyncResult = SyncSuccess | SyncFailure;

export interface SyncSuccess {
  success: true;
  provider: string;
  templateId: string;
  details?: unknown;
}

export interface SyncFailure {
  success: false;
  provider: string;
  error: string;
}

// Template CRUD Result Types
export type TemplateResult = TemplateResultSuccess | TemplateResultFailure;

export interface TemplateResultSuccess {
  success: true;
  template: EmailTemplate & { id: string };
}

export interface TemplateResultFailure {
  success: false;
  error: string;
}

export type TemplateListResult = TemplateListSuccess | TemplateListFailure;

export interface TemplateListSuccess {
  success: true;
  templates: Array<{ id: string; name: string }>;
  nextPageToken?: string | undefined;
}

export interface TemplateListFailure {
  success: false;
  error: string;
}

export type DeleteResult = DeleteSuccess | DeleteFailure;

export interface DeleteSuccess {
  success: true;
}

export interface DeleteFailure {
  success: false;
  error: string;
}

// List Options
export interface ListOptions {
  pageSize?: number | undefined;
  pageToken?: string | undefined;
}

// Re-export provider configs
export * from './providers.js';
