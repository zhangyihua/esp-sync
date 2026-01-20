# ESP Sync

A TypeScript library for synchronizing email templates to mainstream Email Service Providers (ESPs).

## Features

- **Full CRUD Support**: Create, Read, Update, and Delete templates across all providers
- **Multiple ESP Support**: SendGrid, Klaviyo, Mailchimp (Marketing), Mandrill (Transactional), Brevo (Sendinblue), Amazon SES
- **Type-Safe**: Discriminated unions for result types, strict TypeScript configuration
- **Retry Mechanism**: Exponential backoff with configurable retries for transient failures
- **Provider Pattern**: Easily extendable architecture for adding new ESPs
- **Template Validation**: Built-in validation before syncing
- **Zero Dependencies**: Uses native `fetch` (Node.js 18+), AWS SDK is optional

## Installation

```bash
npm install esp-sync
```

For Amazon SES support, also install the AWS SDK:

```bash
npm install @aws-sdk/client-sesv2
```

## Quick Start

```typescript
import { ESPSync, SendGridProvider } from 'esp-sync';

// 1. Initialize the orchestrator
const espSync = new ESPSync();

// 2. Register providers
espSync.registerProvider(new SendGridProvider({
  apiKey: 'YOUR_SENDGRID_API_KEY'
}));

// 3. Define your template
const template = {
  name: 'Welcome Email',
  subject: 'Welcome to our service!',
  html: '<h1>Hello {{name}}</h1>',
  text: 'Hello {{name}}',
};

// 4. Create template
const result = await espSync.createTemplate('SendGrid', template);

if (result.success) {
  console.log('Template created:', result.templateId);
} else {
  console.error('Failed:', result.error);
}
```

## Supported Providers

### SendGrid

```typescript
import { SendGridProvider } from 'esp-sync';

const provider = new SendGridProvider({
  apiKey: 'SG.xxxxx',
  generation: 'dynamic', // or 'legacy'
  retry: {
    maxRetries: 3,
    initialDelayMs: 1000,
    maxDelayMs: 30000,
  },
});
```

### Klaviyo

```typescript
import { KlaviyoProvider } from 'esp-sync';

const provider = new KlaviyoProvider({
  apiKey: 'pk_xxxxx',
  editorType: 'CODE', // or 'SYSTEM_DRAGGABLE'
});
```

### Mailchimp (Marketing)

For marketing email campaigns and templates. Uses Mailchimp's Marketing API v3.

```typescript
import { MailchimpProvider } from 'esp-sync';

const provider = new MailchimpProvider({
  apiKey: 'abc123-us21', // API key includes data center suffix
  folderId: 'optional-folder-id', // Organize templates in folders
});

// Or provide data center explicitly
const provider2 = new MailchimpProvider({
  apiKey: 'abc123',
  dataCenter: 'us21',
});
```

> **Note**: For transactional emails, use `MandrillProvider` instead.

### Mandrill (Mailchimp Transactional)

For transactional emails (order confirmations, password resets, etc.). Uses Mandrill API.

```typescript
import { MandrillProvider } from 'esp-sync';

const provider = new MandrillProvider({
  apiKey: 'xxxxx',
  fromEmail: 'noreply@example.com',
  fromName: 'My Company',
  autoPublish: true,
  labels: ['transactional'],
});
```

> **Note**: For marketing campaigns, use `MailchimpProvider` instead.

### Brevo (Sendinblue)

```typescript
import { BrevoProvider } from 'esp-sync';

const provider = new BrevoProvider({
  apiKey: 'xkeysib-xxxxx',
  sender: {
    name: 'My Company',
    email: 'noreply@example.com',
  },
  replyTo: 'support@example.com',
  isActive: true,
});
```

### Amazon SES

```typescript
import { AmazonSESProvider } from 'esp-sync';

const provider = new AmazonSESProvider({
  accessKeyId: 'AKIAXXXXX',
  secretAccessKey: 'xxxxx',
  region: 'us-east-1',
  sessionToken: 'optional-session-token',
});
```

## CRUD Operations

### Create Template

```typescript
const result = await espSync.createTemplate('SendGrid', {
  name: 'Welcome Email',
  subject: 'Welcome!',
  html: '<h1>Welcome</h1>',
});

if (result.success) {
  console.log('Created:', result.templateId);
}
```

### Get Template

```typescript
const result = await espSync.getTemplate('SendGrid', 'template-id');

if (result.success) {
  console.log('Template:', result.template);
}
```

### List Templates

```typescript
const result = await espSync.listTemplates('SendGrid', {
  pageSize: 50,
  pageToken: 'next-page-token',
});

if (result.success) {
  console.log('Templates:', result.templates);
  console.log('Next page:', result.nextPageToken);
}
```

### Update Template

```typescript
const result = await espSync.updateTemplate('SendGrid', 'template-id', {
  name: 'Updated Welcome Email',
  subject: 'Welcome Back!',
  html: '<h1>Welcome Back</h1>',
});
```

### Delete Template

```typescript
const result = await espSync.deleteTemplate('SendGrid', 'template-id');

if (result.success) {
  console.log('Deleted successfully');
}
```

### Broadcast to All Providers

```typescript
const results = await espSync.createTemplateToAll(template);

for (const result of results) {
  if (result.success) {
    console.log(`${result.provider}: ${result.templateId}`);
  } else {
    console.error(`${result.provider}: ${result.error}`);
  }
}
```

## Provider Management

```typescript
// Register provider
espSync.registerProvider(new SendGridProvider({ apiKey: 'xxx' }));

// Check if registered
espSync.hasProvider('SendGrid'); // true

// Get provider instance
const provider = espSync.getProvider('SendGrid');

// List all providers
espSync.getRegisteredProviders(); // ['SendGrid', 'Klaviyo', ...]

// Unregister provider
espSync.unregisterProvider('SendGrid');
```

## Error Handling

ESP Sync provides typed errors for different failure scenarios:

```typescript
import {
  ValidationError,
  ProviderError,
  NetworkError,
  ConfigurationError,
} from 'esp-sync';

try {
  await provider.createTemplate(template);
} catch (error) {
  if (error instanceof ValidationError) {
    console.error('Invalid template:', error.errors);
  } else if (error instanceof ProviderError) {
    console.error('API error:', error.statusCode, error.response);
  } else if (error instanceof NetworkError) {
    console.error('Network failed:', error.cause);
  } else if (error instanceof ConfigurationError) {
    console.error('Bad config:', error.message);
  }
}
```

## Type-Safe Results

Results use discriminated unions for type safety:

```typescript
const result = await espSync.createTemplate('SendGrid', template);

if (result.success) {
  // TypeScript knows: result.templateId exists
  console.log(result.templateId);
} else {
  // TypeScript knows: result.error exists
  console.error(result.error);
}
```

## Retry Configuration

All providers support configurable retry with exponential backoff:

```typescript
const provider = new SendGridProvider({
  apiKey: 'xxx',
  retry: {
    maxRetries: 5,        // Maximum retry attempts (default: 3)
    initialDelayMs: 500,  // Initial delay in ms (default: 1000)
    maxDelayMs: 60000,    // Maximum delay in ms (default: 30000)
  },
});
```

Retries are automatically applied for:
- HTTP 5xx errors (server errors)
- HTTP 429 (rate limiting)
- Network timeouts

## Adding a Custom Provider

Extend `BaseProvider` to add support for a new ESP:

```typescript
import {
  BaseProvider,
  EmailTemplate,
  SyncResult,
  TemplateResult,
  TemplateListResult,
  DeleteResult,
  ListOptions,
} from 'esp-sync';

export class MyESPProvider extends BaseProvider {
  public readonly name = 'MyESP';

  constructor(private config: { apiKey: string }) {
    super();
  }

  async createTemplate(template: EmailTemplate): Promise<SyncResult> {
    // Implement API call
    return this.createSuccessResult('template-id', { extra: 'data' });
  }

  async getTemplate(templateId: string): Promise<TemplateResult> {
    // Implement API call
    return {
      success: true,
      template: { id: templateId, name: 'Name', subject: 'Subject', html: '<p>HTML</p>' },
    };
  }

  async listTemplates(options?: ListOptions): Promise<TemplateListResult> {
    // Implement API call
    return {
      success: true,
      templates: [{ id: '1', name: 'Template 1' }],
    };
  }

  async updateTemplate(templateId: string, template: EmailTemplate): Promise<SyncResult> {
    // Implement API call
    return this.createSuccessResult(templateId);
  }

  async deleteTemplate(templateId: string): Promise<DeleteResult> {
    // Implement API call
    return { success: true };
  }
}
```

## Requirements

- Node.js >= 18.0.0 (for native fetch)
- TypeScript >= 5.0 (recommended)

## License

MIT
