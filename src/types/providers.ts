// Retry Configuration
export interface RetryConfig {
  /** Maximum retry attempts, default 3 */
  maxRetries?: number | undefined;
  /** Initial delay in milliseconds, default 1000 */
  initialDelayMs?: number | undefined;
  /** Maximum delay in milliseconds, default 30000 */
  maxDelayMs?: number | undefined;
}

// Base Provider Configuration
export interface BaseProviderConfig {
  apiKey: string;
  /** Retry configuration */
  retry?: RetryConfig | undefined;
}

// Klaviyo Configuration
export interface KlaviyoConfig extends BaseProviderConfig {
  /** Template editor type */
  editorType?: 'CODE' | 'SYSTEM_DRAGGABLE' | undefined;
}

// Mailchimp Marketing Configuration
export interface MailchimpConfig extends BaseProviderConfig {
  /** Data center (extracted from API key if not provided, e.g., 'us1', 'us21') */
  dataCenter?: string | undefined;
  /** Folder ID to organize templates */
  folderId?: string | undefined;
}

// Mandrill (Mailchimp Transactional) Configuration
export interface MandrillConfig extends BaseProviderConfig {
  fromEmail?: string | undefined;
  fromName?: string | undefined;
  autoPublish?: boolean | undefined;
  labels?: string[] | undefined;
}

// Brevo Configuration
export interface BrevoConfig extends BaseProviderConfig {
  sender: { name: string; email: string };
  replyTo?: string | undefined;
  isActive?: boolean | undefined;
}

// Amazon SES Configuration (uses AWS credentials, not apiKey)
export interface AmazonSESConfig {
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
  sessionToken?: string | undefined;
  retry?: RetryConfig | undefined;
}

// SendGrid Configuration
export interface SendGridConfig extends BaseProviderConfig {
  /** Template generation: dynamic or legacy, defaults to dynamic */
  generation?: 'dynamic' | 'legacy' | undefined;
}

// Legacy ProviderConfig for backwards compatibility
export interface ProviderConfig {
  apiKey: string;
  [key: string]: unknown;
}
