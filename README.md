# ESP Sync

A TypeScript library for synchronizing email templates to mainstream Email Service Providers (ESPs).

## Features

- **Unified Interface**: Sync to any ESP using a standard API.
- **Provider Architecture**: Easily extendable to support new ESPs.
- **Template Validation**: Built-in validation to ensure template integrity before syncing.
- **Multi-Provider Support**: Sync a single template to multiple ESPs simultaneously.

## Installation

```bash
npm install esp-sync
```

## Quick Start

```typescript
import { ESPSync, MockProvider, SendGridProvider } from 'esp-sync';

// 1. Initialize the orchestrator
const espSync = new ESPSync();

// 2. Register providers
espSync.registerProvider(new MockProvider());
espSync.registerProvider(new SendGridProvider({ 
  apiKey: 'YOUR_SENDGRID_API_KEY' 
}));

// 3. Define your template
const template = {
  name: 'Welcome Email',
  subject: 'Welcome to our service!',
  html: '<h1>Hello {{name}}</h1>',
  metadata: {
    category: 'Onboarding'
  }
};

// 4. Sync to a specific provider
const result = await espSync.syncToProvider('SendGrid', template);
console.log(result);

// Or sync to all registered providers
const results = await espSync.syncToAll(template);
console.log(results);
```

## Architecture

The project follows a **Provider Pattern**:

- `IESPProvider`: Interface defining the contract for all providers.
- `BaseProvider`: Abstract class providing shared logic (validation, result formatting).
- `ESPSync`: Orchestrator class for managing providers and execution.

## Adding a New Provider

To add a new provider, extend the `BaseProvider` class:

```typescript
import { BaseProvider, EmailTemplate, SyncResult } from 'esp-sync';

export class MyNewESPProvider extends BaseProvider {
  public readonly name = 'MyNewESP';

  public async syncTemplate(template: EmailTemplate): Promise<SyncResult> {
    this.validateTemplate(template);
    
    // Implement your ESP specific API logic here
    // ...

    return this.createSuccessResult('remote-id');
  }
}
```

## License

MIT
