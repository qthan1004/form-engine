# form-engine — Hướng dẫn sử dụng

> React adapter cho form-core. Form theo schema với full control.

## Tổng quan

`form-engine` là tầng React adapter kết nối `form-core` với React components. Cung cấp `useFormEngine` hook, `FormEngineRenderer` component, và các built-in field components.

## Kiến trúc

```
form-engine/
├── hooks/
│   └── useFormEngine.ts          ← React hook → wrap form-core API
├── helpers/
│   └── initializeFormEngine.ts   ← Init core + đăng ký React components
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
│   └── components.ts             ← Registry React components
├── types/
│   ├── components.ts             ← FieldProps, FormEngineProps
│   └── index.ts                  ← Re-exports từ form-core
├── plugins/
│   └── index.ts                  ← Re-exports từ form-plugins
└── index.ts                      ← Entry point chính
```

## Bắt đầu nhanh

```tsx
import React, { useState } from "react";
import { initializeFormEngine, FormEngineRenderer } from "./form-engine";

// Khởi tạo 1 lần khi app startup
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
            placeholder: "Nhập email",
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

## Khái niệm chính

### Controlled Data & Errors

Form engine **không bao giờ tự lưu state**. Tất cả data và errors được quản lý bên ngoài:

```tsx
// Data truyền VÀO qua props
<FormEngineRenderer data={formData} errors={formErrors} ... />

// Thay đổi truyền RA qua callbacks
onChange={(newData) => setFormData(newData)}
onError={(newErrors) => setFormErrors(newErrors)}
```

### Cấu trúc Schema

```typescript
interface FormSchema {
  metadata?: { title?: string; description?: string };
  rows: RowSchema[];
  events?: EventDefinition[];
  commands?: CommandDefinition[];
}

interface RowSchema {
  fields: FieldSchema[];  // 1-3 fields mỗi row
  className?: string;
}

interface FieldSchema {
  type: string;           // Loại component ('input', 'select', ...)
  path: string;           // Đường dẫn data ('user.email')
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

// Sử dụng API
api.getValue("email");
api.setValue("email", "new@example.com");
await api.executeCommand("validateAll");
await api.executeCommand("submit");
```

## Built-in Components

| Type | Component | Mô tả |
|------|-----------|--------|
| `input` / `text` | InputField | Text input |
| `textarea` | TextareaField | Nhiều dòng text |
| `select` | SelectField | Dropdown select |
| `checkbox` | CheckboxField | Checkbox |
| `number` | NumberField | Input số |
| `email` | EmailField | Input email |
| `table` | TableField | Bảng nhập liệu lặp lại |

### Đăng ký Custom Component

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

## Tích hợp Plugin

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

## Ví dụ

Thư mục `/examples` chứa các ví dụ đầy đủ:

| File | Mô tả |
|------|--------|
| `example-basic.tsx` | Form liên hệ cơ bản |
| `example-advanced.tsx` | Form nhiều section với validation |
| `example-custom-component.tsx` | Custom components, events, commands |
| `example-load-data.tsx` | Load data (chế độ chỉnh sửa) |
| `example-profile.tsx` | Form profile nhiều cột |
| `example-relationships.tsx` | Phụ thuộc giữa các field (quốc gia → thành phố) |
| `example-validation-custom.tsx` | Custom validation events |
