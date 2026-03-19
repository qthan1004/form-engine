# form-core — Guide

> Framework-agnostic form engine core. Zero dependencies.

## Overview

`form-core` contains all form processing logic: **state management**, **event pipeline**, **validation**, **commands**, and **plugin system** — completely independent of any UI framework.

## Architecture

```
form-core/
├── types/                    ← Pure TypeScript types
│   ├── schema.ts             ← FormSchema, FieldSchema, RowSchema
│   ├── events.ts             ← EventContext, EventHandler, EventDefinition
│   ├── commands.ts           ← CommandContext, CommandHandler
│   ├── api.ts                ← FormEngineAPI, StateAccessor
│   └── state.ts              ← FormState, FormPlugin
├── registry/
│   ├── events.ts             ← Event handler registry
│   └── commands.ts           ← Command handler registry
├── builtins/
│   ├── constants/            ← Validation messages & patterns
│   ├── validation/           ← validateRequired, validateEmail, ...
│   ├── transforms/           ← trim, lowercase, uppercase, toNumber, format, ...
│   └── commands/             ← clearForm, resetForm, loadData, validateAll, submit, ...
├── validation/               ← Schema validation (validateFormSchema)
├── api.ts                    ← createFormEngineAPI() factory
└── index.ts                  ← Main entry point
```

## Quick Start

### 1. Initialize

```typescript
import { initializeFormCore, createFormEngineAPI } from "./form-core";

// Call once at app startup
initializeFormCore();
```

### 2. Create API with StateAccessor

```typescript
let data: Record<string, any> = {};
let errors: Record<string, string[]> = {};
const schema = { rows: [/* ... */] };

// StateAccessor — abstract interface to read state
const accessor = {
  getData: () => data,
  getErrors: () => errors,
  getSchema: () => schema,
};

const api = createFormEngineAPI(
  accessor,
  (newData) => { data = newData; },
  (newErrors) => { errors = newErrors; },
);
```

### 3. Use the API

```typescript
// Read / write values
api.setValue("user.name", "Alice");
api.getValue("user.name"); // → "Alice"

// Manage errors
api.setError("email", ["Invalid email"]);
api.getError("email"); // → ["Invalid email"]

// Run event pipeline
const trimmed = await api.executeEvents(
  [{ key: "trim" }, { key: "lowercase" }],
  "name",
  "  HELLO  ",
  { path: "name", type: "input" },
);
// → "hello"

// Execute commands
await api.executeCommand("loadData", { name: "Alice", age: 30 });
await api.executeCommand("validateAll");
await api.executeCommand("clearForm");
```

## API Reference

### `initializeFormCore()`

Registers all built-in events and commands. Call once.

### `createFormEngineAPI(accessor, setData, setErrors)`

| Parameter | Type | Description |
|-----------|------|-------------|
| `accessor` | `StateAccessor` | Object with `getData()`, `getErrors()`, `getSchema()` |
| `setData` | `(data) => void` | Callback to update data |
| `setErrors` | `(errors) => void` | Callback to update errors |

### FormEngineAPI Methods

| Method | Description |
|--------|-------------|
| `getValue(path)` | Get value at path (dot notation) |
| `setValue(path, value)` | Update value |
| `getError(path)` | Get error list at path |
| `setError(path, errors)` | Update errors |
| `getData()` | Deep clone snapshot of all data |
| `getErrors()` | Deep clone snapshot of all errors |
| `executeEvents(events, path, value, field)` | Run event pipeline sequentially |
| `executeCommand(key, payload?)` | Execute a registered command |
| `on(event, handler)` | Subscribe to an event |
| `emit(event, ...args)` | Emit an event |

## Built-in Events

### Validators

| Key | Description | Args |
|-----|-------------|------|
| `validateRequired` | Check value is not empty | `{ message?: string }` |
| `validateEmail` | Check email format | `{ message?: string }` |
| `validateMinLength` | Check minimum length | `{ minLength: number, message?: string }` |
| `validateMaxLength` | Check maximum length | `{ max: number, message?: string }` |
| `validateRange` | Check value in range | `{ min: number, max: number, message?: string }` |
| `validateNumber` | Check value is a number | `{ message?: string }` |
| `validatePattern` | Check value matches regex | `{ pattern: string, message?: string }` |
| `validateUrl` | Check URL format | `{ message?: string }` |
| `validateMatch` | Check two fields match | `{ matchField: string, message?: string }` |

### Transforms

| Key | Description |
|-----|-------------|
| `trim` | Remove leading/trailing whitespace |
| `lowercase` | Convert to lowercase |
| `uppercase` | Convert to UPPERCASE |
| `toNumber` | Convert string → number |
| `format` | Format by style (`lowercase`, `uppercase`, `capitalize`, `title`) |
| `clearErrors` | Clear all errors for current field |

## Built-in Commands

| Key | Description | Payload |
|-----|-------------|---------| 
| `clearForm` | Clear all data + errors | — |
| `resetErrors` | Clear errors only | — |
| `resetForm` | Reset to initial state | `{ initialData?: object }` |
| `loadData` | Load new data (overwrite) | `Record<string, any>` |
| `mergeData` | Merge data into current state | `Record<string, any>` |
| `setValue` | Set one field value | `{ path: string, value: any }` |
| `setError` | Set one field error | `{ path: string, errors: string[] }` |
| `validateAll` | Validate entire form per schema | — |
| `submit` | Validate + call callback | `{ onSuccess: fn, onError?: fn }` |

## Custom Events & Commands

### Register Custom Event

```typescript
import { registerEvent } from "./form-core";
import type { EventHandler } from "./form-core";

const validatePhone: EventHandler = (context, args) => {
  const phoneRegex = /^[0-9]{10,11}$/;
  const currentErrors = context.getError(context.path);
  const message = args?.message || "Invalid phone number";

  if (context.value && !phoneRegex.test(context.value)) {
    if (!currentErrors.includes(message)) {
      context.setError(context.path, [...currentErrors, message]);
    }
  } else {
    context.setError(context.path, currentErrors.filter(e => e !== message));
  }
  return context.value;
};

registerEvent("validatePhone", validatePhone);
```

### Register Custom Command

```typescript
import { registerCommand } from "./form-core";
import type { CommandHandler } from "./form-core";

const autoFill: CommandHandler = (context, payload) => {
  const { template } = payload;
  context.setData({ ...context.data, ...template });
  context.setErrors({});
};

registerCommand("autoFill", autoFill);
```

## StateAccessor Pattern

`StateAccessor` is the abstract interface that keeps form-core framework-free:

```typescript
interface StateAccessor {
  getData: () => Record<string, any>;
  getErrors: () => Record<string, string[]>;
  getSchema: () => any;
}
```

| Framework | Implementation |
|-----------|---------------|
| **React** | `useRef` + StateAccessor wrapper |
| **Vue** | `reactive()` → StateAccessor wrapper |
| **Vanilla JS** | Plain object → StateAccessor |
