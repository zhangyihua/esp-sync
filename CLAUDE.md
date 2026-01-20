# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build and Development Commands

```bash
# Install dependencies
npm install

# Build TypeScript to dist/
npm run build

# Run all tests (uses ESM mode)
npm test

# Run a single test file
node --experimental-vm-modules node_modules/jest/bin/jest.js tests/ESPSync.test.ts

# Run tests matching a pattern
node --experimental-vm-modules node_modules/jest/bin/jest.js -t "should sync template"
```

## Architecture

ESP Sync is a TypeScript library for synchronizing email templates to Email Service Providers (ESPs) using the **Provider Pattern**.

### Core Components

- **`ESPSync`** (`src/core/ESPSync.ts`): Orchestrator that manages provider registration and dispatches sync operations. Supports syncing to a single provider or broadcasting to all registered providers.

- **`IESPProvider`** (`src/core/IESPProvider.ts`): Interface contract requiring a `name` property and `syncTemplate()` method.

- **`BaseProvider`** (`src/core/BaseProvider.ts`): Abstract base class implementing `IESPProvider`. Provides shared utilities: `validateTemplate()`, `createSuccessResult()`, `createErrorResult()`.

- **`TemplateValidator`** (`src/core/TemplateValidator.ts`): Static validator ensuring templates have required fields (name, subject, html).

### Adding a New Provider

1. Create a new file in `src/providers/`
2. Extend `BaseProvider`
3. Implement `syncTemplate()` method
4. Export from `src/index.ts`

### Key Types

- `EmailTemplate`: Core data structure with `name`, `subject`, `html`, optional `text` and `metadata`
- `SyncResult`: Return type with `success`, `provider`, optional `templateId`, `error`, `details`
- `ProviderConfig`: Configuration object requiring `apiKey`

## Project Configuration

- ESM modules (`"type": "module"` in package.json)
- TypeScript with `nodenext` module resolution
- Strict mode with `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` enabled
- Jest with ts-jest ESM preset
