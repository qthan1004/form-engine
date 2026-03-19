# Form Engine

A complete, extensible, plugin-driven form engine for React applications. Build dynamic forms from schemas with full control over data, validation, and behavior.

## Features

✅ **Schema-Driven** - Define forms using JSON schemas  
✅ **Fully Controlled** - External data and error management  
✅ **Plugin Architecture** - Register custom components, events, and commands  
✅ **Event Pipeline** - Chain transformations and validations  
✅ **Command System** - Execute global form actions  
✅ **TypeScript** - Full type safety and IntelliSense support  
✅ **Responsive** - Built-in support for multi-column layouts

## Table of Contents

- [Installation](#installation)
- [Quick Start](#quick-start)
- [Core Concepts](#core-concepts)
  - [Controlled Data & Errors](#controlled-data--errors)
  - [Schema Structure](#schema-structure)
  - [Component Registry](#component-registry)
  - [Event System](#event-system)
  - [Command System](#command-system)
- [API Reference](#api-reference)
- [Built-in Components](#built-in-components)
- [Built-in Events](#built-in-events)
- [Built-in Commands](#built-in-commands)
- [Custom Extensions](#custom-extensions)
- [Examples](#examples)

## Installation

```bash
# Copy the form-engine folder into your project
# Then import and initialize
```

## Quick Start

```tsx
import React, { useState } from "react";
import { initializeFormEngine, FormEngineRenderer } from "./form-engine";

// Initialize once at app startup
initializeFormEngine();

function MyForm() {
  const [data, setData] = useState({});
  const [errors, setErrors] = useState({});

  const schema = {
    rows: [
      {
        fields: [
          {
            type: "input",
            path: "email",
            label: "Email",
            placeholder: "Enter your email",
            events: [
              { key: "trim" },
              { key: "lowercase" },
              { key: "validateEmail" },
            ],
          },
        ],
      },
    ],
  };

  return (
    <FormEngineRenderer
      data={data}
      errors={errors}
      schema={schema}
      onChange={setData}
      onError={setErrors}
    />
  );
}
```

## Core Concepts

### Controlled Data & Errors

The form engine **never stores its own state**. All data and errors are controlled externally:

```tsx
// ✅ Data flows IN from props
<FormEngineRenderer data={formData} errors={formErrors} ... />

// ✅ Updates flow OUT via callbacks
onChange={(newData) => setFormData(newData)}
onError={(newErrors) => setFormErrors(newErrors)}
```

**Key Principles:**

- Form data comes from `props.data`
- Form errors come from `props.errors`
- Changes are emitted via `onChange` and `onError`
- The engine never mutates props (always clones)

### Schema Structure

Forms are defined using a declarative schema:

```typescript
interface FormSchema {
  metadata?: {
    title?: string;
    description?: string;
  };
  rows: RowSchema[];
  events?: EventDefinition[];
  commands?: CommandDefinition[];
}

interface RowSchema {
  fields: FieldSchema[]; // 1-3 fields per row
  className?: string;
}

interface FieldSchema {
  type: string; // Component type (e.g., 'input', 'select')
  path: string; // Data path (e.g., 'user.email')
  label?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  events?: EventDefinition[];
  options?: Array<{ label: string; value: any }>;
  props?: Record<string, any>;
}
```

**Example:**

```typescript
const schema = {
  metadata: {
    title: "User Registration",
    description: "Create your account",
  },
  rows: [
    {
      // Row with 2 fields (side by side)
      fields: [
        {
          type: "input",
          path: "firstName",
          label: "First Name",
          required: true,
        },
        {
          type: "input",
          path: "lastName",
          label: "Last Name",
          required: true,
        },
      ],
    },
    {
      // Row with 1 field (full width)
      fields: [
        {
          type: "email",
          path: "email",
          label: "Email Address",
          events: [
            { key: "trim" },
            { key: "lowercase" },
            { key: "validateEmail" },
          ],
        },
      ],
    },
  ],
};
```

### Component Registry

Register custom field components to extend the form engine:

```tsx
import { registerComponent } from './form-engine';

// Define your component
const CustomField: React.FC<FieldProps> = ({ field, value, errors, onChange }) => {
  return (
    <div className="form-field">
      <label>{field.label}</label>
      <input value={value} onChange={(e) => onChange(e.target.value)} />
      {errors?.map(err => <span key={err}>{err}</span>)}
    </div>
  );
};

// Register it
registerComponent('customField', CustomField);

// Use in schema
{
  type: 'customField',
  path: 'myField',
  label: 'My Custom Field',
}
```

### Event System

Events are field-level transformations and validations that run in a pipeline:

```typescript
{
  type: 'input',
  path: 'email',
  events: [
    { key: 'trim' },                    // 1. Remove whitespace
    { key: 'lowercase' },               // 2. Convert to lowercase
    { key: 'validateEmail' },           // 3. Validate format
  ],
}
```

**Event Handler Signature:**

```typescript
type EventHandler = (context: EventContext, args?: any) => any | Promise<any>;

interface EventContext {
  value: any; // Current field value
  data: Record<string, any>; // Complete form data
  errors: Record<string, string[]>; // Complete form errors
  path: string; // Current field path
  setValue: (path: string, value: any) => void;
  setError: (path: string, errors: string[]) => void;
  getValue: (path: string) => any;
  getError: (path: string) => string[];
  executeCommand: (key: string, payload?: any) => Promise<any>;
}
```

**Register Custom Events:**

```typescript
import { registerEvent } from "./form-engine";

registerEvent("customValidation", (context, args) => {
  if (context.value.length < args.minLength) {
    context.setError(context.path, ["Value too short"]);
  }
  return context.value;
});
```

### Command System

Commands are global actions that operate on the entire form:

```typescript
import { useFormEngine } from "./form-engine";

function MyForm() {
  const api = useFormEngine(data, errors, schema, onChange, onError);

  const handleSubmit = async () => {
    await api.executeCommand("validateAll");
    await api.executeCommand("submit");
  };

  const handleClear = async () => {
    await api.executeCommand("resetForm");
  };
}
```

**Command Handler Signature:**

```typescript
type CommandHandler = (
  context: CommandContext,
  payload?: any,
) => any | Promise<any>;

interface CommandContext {
  data: Record<string, any>;
  errors: Record<string, string[]>;
  schema: FormSchema;
  setValue: (path: string, value: any) => void;
  setError: (path: string, errors: string[]) => void;
  getValue: (path: string) => any;
  getError: (path: string) => string[];
  setData: (data: Record<string, any>) => void;
  setErrors: (errors: Record<string, string[]>) => void;
  executeEvents: (
    events: EventDefinition[],
    path: string,
    value: any,
  ) => Promise<any>;
}
```

**Register Custom Commands:**

```typescript
import { registerCommand } from "./form-engine";

registerCommand("myCommand", (context, payload) => {
  context.setData({ ...context.data, timestamp: Date.now() });
});
```

## API Reference

### useFormEngine Hook

```typescript
const api = useFormEngine(data, errors, schema, onChange, onError);
```

**Returns:**

```typescript
interface FormEngineAPI {
  getValue: (path: string) => any;
  setValue: (path: string, value: any) => void;
  getError: (path: string) => string[];
  setError: (path: string, errors: string[]) => void;
  getData: () => Record<string, any>;
  getErrors: () => Record<string, string[]>;
  executeCommand: (key: string, payload?: any) => Promise<any>;
  executeEvents: (
    events: EventDefinition[],
    path: string,
    value: any,
  ) => Promise<any>;
}
```

**Example:**

```typescript
const api = useFormEngine(data, errors, schema, setData, setErrors);

// Get/set values
const email = api.getValue("user.email");
api.setValue("user.email", "new@example.com");

// Get/set errors
const emailErrors = api.getError("user.email");
api.setError("user.email", ["Invalid email"]);

// Execute commands
await api.executeCommand("validateAll");
await api.executeCommand("submit");
```

## Built-in Components

| Type       | Description          |
| ---------- | -------------------- |
| `input`    | Text input field     |
| `text`     | Alias for input      |
| `textarea` | Multi-line text area |
| `select`   | Dropdown select      |
| `checkbox` | Checkbox input       |
| `number`   | Number input         |
| `email`    | Email input          |

## Built-in Events

| Event Key           | Description                 | Args                                                               |
| ------------------- | --------------------------- | ------------------------------------------------------------------ |
| `trim`              | Remove whitespace           | -                                                                  |
| `lowercase`         | Convert to lowercase        | -                                                                  |
| `uppercase`         | Convert to uppercase        | -                                                                  |
| `validateRequired`  | Validate field is not empty | -                                                                  |
| `validateEmail`     | Validate email format       | -                                                                  |
| `validateMinLength` | Validate minimum length     | `{ minLength: number }`                                            |
| `validateMaxLength` | Validate maximum length     | `{ maxLength: number }`                                            |
| `validateRange`     | Validate number range       | `{ min: number, max: number }`                                     |
| `toNumber`          | Convert to number           | -                                                                  |
| `format`            | Format string               | `{ style: 'lowercase' \| 'uppercase' \| 'capitalize' \| 'title' }` |
| `clearErrors`       | Clear field errors          | -                                                                  |

## Built-in Commands

| Command Key   | Description           | Payload                              |
| ------------- | --------------------- | ------------------------------------ |
| `clearForm`   | Clear all form data   | -                                    |
| `resetErrors` | Clear all errors      | -                                    |
| `resetForm`   | Clear data and errors | -                                    |
| `setValue`    | Set a specific value  | `{ path: string, value: any }`       |
| `setError`    | Set a specific error  | `{ path: string, errors: string[] }` |
| `validateAll` | Validate all fields   | -                                    |
| `submit`      | Validate and submit   | -                                    |
| `loadData`    | Load data into form   | `Record<string, any>`                |
| `mergeData`   | Merge data into form  | `Record<string, any>`                |

## Custom Extensions

### Custom Component

```tsx
import { registerComponent } from "./form-engine";
import { FieldProps } from "./form-engine/types";

const RatingField: React.FC<FieldProps> = ({ field, value, onChange }) => {
  return (
    <div>
      <label>{field.label}</label>
      {[1, 2, 3, 4, 5].map((star) => (
        <button key={star} onClick={() => onChange(star)}>
          {star <= value ? "★" : "☆"}
        </button>
      ))}
    </div>
  );
};

registerComponent("rating", RatingField);
```

### Custom Event

```typescript
import { registerEvent } from "./form-engine";

registerEvent("validatePhone", (context) => {
  const phoneRegex = /^\d{10}$/;
  if (!phoneRegex.test(context.value)) {
    context.setError(context.path, ["Invalid phone number"]);
  }
  return context.value;
});
```

### Custom Command

```typescript
import { registerCommand } from "./form-engine";

registerCommand("prefillUser", (context, payload) => {
  context.setData({
    firstName: payload.firstName,
    lastName: payload.lastName,
    email: payload.email,
  });
});
```

## Examples

See the `/examples` folder for complete examples:

- **example-basic.tsx** - Basic contact form
- **example-custom-component.tsx** - Custom components, events, and commands

## Architecture

```
/form-engine
  /core              - Core engine logic and API
  /registry          - Component, event, and command registries
  /hooks             - React hooks (useFormEngine)
  /types             - TypeScript type definitions
  /components        - FormEngineRenderer and built-in fields
  /builtins          - Built-in events and commands
  /examples          - Usage examples
  index.ts           - Main entry point
```

## License

MIT

---

**Built with ❤️ for extensibility and developer experience**
