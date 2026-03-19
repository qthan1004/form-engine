# form-engine — Guide

> React adapter for form-core. Schema-driven forms with full control.

## Overview

`form-engine` is the React adapter layer that connects `form-core` to React components. It provides the `useFormEngine` hook, `FormEngineRenderer` component, and built-in field components.

## Architecture

```
form-engine/
├── hooks/
│   └── useFormEngine.ts          ← React hook → wraps form-core API
├── helpers/
│   └── initializeFormEngine.ts   ← Init core + register React components
├── components/
│   ├── FormEngineRenderer.tsx    ← Main renderer (schema → JSX)
│   └── fields/                   ← Built-in field components
│       ├── InputField.tsx
│       ├── SelectField.tsx
│       ├── CheckboxField.tsx
│       ├── NumberField.tsx
│       ├── EmailField.tsx
│       ├── TextareaField.tsx
│       ├── TableField.tsx
│       └── FieldErrors.tsx
├── registry/
│   └── components.ts             ← React component registry
├── types/
│   ├── components.ts             ← FieldProps, FormEngineProps
│   └── index.ts                  ← Re-exports from form-core
├── plugins/
│   └── index.ts                  ← Re-exports from form-plugins
└── index.ts                      ← Main entry point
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
// Data flows IN from props
<FormEngineRenderer data={formData} errors={formErrors} ... />

// Updates flow OUT via callbacks
onChange={(newData) => setFormData(newData)}
onError={(newErrors) => setFormErrors(newErrors)}
```

### Schema Structure

```typescript
interface FormSchema {
  metadata?: { title?: string; description?: string };
  rows: RowSchema[];
  events?: EventDefinition[];
  commands?: CommandDefinition[];
}

interface RowSchema {
  fields: FieldSchema[];  // 1-3 fields per row
  className?: string;
}

interface FieldSchema {
  type: string;           // Component type ('input', 'select', etc.)
  path: string;           // Data path ('user.email')
  label?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  events?: EventDefinition[];
  options?: Array<{ label: string; value: any }>;
  conditions?: FieldConditions;
  dependencies?: FieldDependency;
  props?: Record<string, any>;
}
```

### useFormEngine Hook

```typescript
const api = useFormEngine(data, errors, schema, onChange, onError, {
  plugins: [hydration, dirtyTracking, conditionalFields],
});

// Use the API
api.getValue("email");
api.setValue("email", "new@example.com");
await api.executeCommand("validateAll");
await api.executeCommand("submit");
```

## Built-in Components

| Type | Component | Description |
|------|-----------|-------------|
| `input` / `text` | InputField | Text input |
| `textarea` | TextareaField | Multi-line text area |
| `select` | SelectField | Dropdown select |
| `checkbox` | CheckboxField | Checkbox input |
| `number` | NumberField | Number input |
| `email` | EmailField | Email input |
| `table` | TableField | Repeatable row table |

### Custom Components

```tsx
import { registerComponent } from "./form-engine";
import type { FieldProps } from "./form-engine/types";

const RatingField: React.FC<FieldProps> = ({ field, value, onChange }) => (
  <div>
    <label>{field.label}</label>
    {[1, 2, 3, 4, 5].map((star) => (
      <button key={star} onClick={() => onChange(star)}>
        {star <= value ? "★" : "☆"}
      </button>
    ))}
  </div>
);

registerComponent("rating", RatingField);
```

## Plugin Integration

```tsx
import { createHydrationPlugin, createDirtyTracking, createConditionalFields } from "./form-plugins";

function EditForm({ schema, existingData }) {
  const [data, setData] = useState({});
  const [errors, setErrors] = useState({});

  const hydration = useMemo(() => createHydrationPlugin(), []);
  const dirty = useMemo(() => createDirtyTracking(), []);
  const conditional = useMemo(() => createConditionalFields(schema), [schema]);

  const api = useFormEngine(data, errors, schema, setData, setErrors, {
    plugins: [hydration, dirty, conditional],
  });

  useEffect(() => {
    hydration.hydrate(existingData);
  }, [existingData]);

  return <FormEngineRenderer data={data} errors={errors} schema={schema} onChange={setData} onError={setErrors} />;
}
```

## Examples

The `/examples` folder contains complete working examples:

| File | Description |
|------|-------------|
| `example-basic.tsx` | Basic contact form |
| `example-advanced.tsx` | Multi-section form with validation |
| `example-custom-component.tsx` | Custom components, events, and commands |
| `example-load-data.tsx` | Loading data (edit mode) |
| `example-profile.tsx` | Multi-column profile form |
| `example-relationships.tsx` | Field dependencies (country → city) |
| `example-validation-custom.tsx` | Custom validation events |
