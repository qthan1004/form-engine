# form-core

> Framework-agnostic form engine core. Zero dependencies.

`form-core` chứa toàn bộ logic xử lý form: **state management**, **event pipeline**, **validation**, **commands**, và **plugin system** — hoàn toàn không phụ thuộc vào bất kỳ UI framework nào.

## Kiến trúc

```
form-core/                    ← 0% React
├── types/                    ← Type definitions
│   ├── schema.ts             ← FormSchema, FieldSchema, RowSchema
│   ├── events.ts             ← EventContext, EventHandler, EventDefinition
│   ├── commands.ts           ← CommandContext, CommandHandler, CommandDefinition
│   ├── api.ts                ← FormEngineAPI, StateAccessor
│   └── state.ts              ← FormState, FormPlugin, FormLifecycle
├── registry/
│   ├── events.ts             ← Event handler registry
│   └── commands.ts           ← Command handler registry
├── builtins/
│   ├── constants/            ← Validation messages & patterns
│   ├── validation/           ← validateRequired, validateEmail, validateMinLength...
│   ├── transforms/           ← trim, lowercase, uppercase, toNumber, format...
│   └── commands/             ← clearForm, resetForm, loadData, validateAll, submit...
├── api.ts                    ← createFormEngineAPI() — core factory
├── utils.ts                  ← deepClone, getValueByPath, setValueByPath, isEmpty
└── index.ts                  ← Main entry point
```

## Quick Start

### 1. Khởi tạo

```typescript
import { initializeFormCore, createFormEngineAPI } from "./form-core";

// Gọi 1 lần khi app khởi động
initializeFormCore();
```

### 2. Tạo API với StateAccessor

```typescript
// State container (có thể là React state, Vue reactive, hoặc plain object)
let data: Record<string, any> = {};
let errors: Record<string, string[]> = {};
const schema = { rows: [/* ... */] };

// Tạo StateAccessor — interface trừu tượng để đọc state
const accessor = {
  getData: () => data,
  getErrors: () => errors,
  getSchema: () => schema,
};

// Tạo API
const api = createFormEngineAPI(
  accessor,
  (newData) => { data = newData; },     // setter cho data
  (newErrors) => { errors = newErrors; }, // setter cho errors
);
```

### 3. Sử dụng API

```typescript
// Đọc / ghi giá trị
api.setValue("user.name", "Alice");
api.getValue("user.name"); // → "Alice"

// Quản lý lỗi
api.setError("email", ["Email không hợp lệ"]);
api.getError("email"); // → ["Email không hợp lệ"]

// Snapshot (immutable clone)
const snapshot = api.getData();  // deep clone, không ảnh hưởng state gốc

// Chạy event pipeline
const trimmedValue = await api.executeEvents(
  [{ key: "trim" }, { key: "lowercase" }],
  "name",
  "  HELLO  ",
  { path: "name", type: "input" },
);
// → "hello"

// Thực thi command
await api.executeCommand("loadData", { name: "Alice", age: 30 });
await api.executeCommand("validateAll");
await api.executeCommand("clearForm");
```

## API Reference

### `initializeFormCore()`

Đăng ký tất cả built-in events và commands. Gọi 1 lần duy nhất.

### `createFormEngineAPI(accessor, setData, setErrors)`

Tạo Form Engine API instance.

| Parameter | Type | Mô tả |
|-----------|------|--------|
| `accessor` | `StateAccessor` | Object với `getData()`, `getErrors()`, `getSchema()` |
| `setData` | `(data) => void` | Callback cập nhật data |
| `setErrors` | `(errors) => void` | Callback cập nhật errors |

### FormEngineAPI Methods

| Method | Mô tả |
|--------|--------|
| `getValue(path)` | Lấy giá trị tại path (dot notation) |
| `setValue(path, value)` | Cập nhật giá trị |
| `getError(path)` | Lấy danh sách lỗi tại path |
| `setError(path, errors)` | Cập nhật lỗi |
| `getData()` | Deep clone snapshot toàn bộ data |
| `getErrors()` | Deep clone snapshot toàn bộ errors |
| `executeEvents(events, path, value, field)` | Chạy event pipeline tuần tự |
| `executeCommand(key, payload?)` | Thực thi command đã đăng ký |

## Built-in Events

### Validators

| Key | Mô tả | Args |
|-----|--------|------|
| `validateRequired` | Kiểm tra giá trị không rỗng | `{ message?: string }` |
| `validateEmail` | Kiểm tra định dạng email | `{ message?: string }` |
| `validateMinLength` | Kiểm tra độ dài tối thiểu | `{ minLength: number, message?: string }` |
| `validateMaxLength` | Kiểm tra độ dài tối đa | `{ max: number, message?: string }` |
| `validateRange` | Kiểm tra giá trị trong khoảng | `{ min: number, max: number, message?: string }` |

### Transforms

| Key | Mô tả |
|-----|--------|
| `trim` | Xóa khoảng trắng đầu/cuối |
| `lowercase` | Chuyển thành chữ thường |
| `uppercase` | Chuyển thành chữ HOA |
| `toNumber` | Chuyển string → number |
| `format` | Format theo style (`lowercase`, `uppercase`, `capitalize`, `title`) |
| `clearErrors` | Xóa toàn bộ lỗi của field hiện tại |

## Built-in Commands

| Key | Mô tả | Payload |
|-----|--------|---------|
| `clearForm` | Xóa toàn bộ data + errors | — |
| `resetErrors` | Chỉ xóa errors | — |
| `resetForm` | Reset về initial state | `{ initialData?: object }` |
| `loadData` | Load data mới (ghi đè hoàn toàn) | `Record<string, any>` |
| `mergeData` | Merge data vào state hiện tại | `Record<string, any>` |
| `setValue` | Set giá trị 1 field | `{ path: string, value: any }` |
| `setError` | Set lỗi 1 field | `{ path: string, errors: string[] }` |
| `validateAll` | Validate toàn bộ form theo schema | — |
| `submit` | Validate + gọi callback | `{ onSuccess: fn, onError?: fn }` |

## Custom Events & Commands

### Đăng ký custom event

```typescript
import { registerEvent } from "./form-core";
import type { EventHandler } from "./form-core";

const validatePhone: EventHandler = (context, args) => {
  const phoneRegex = /^[0-9]{10,11}$/;
  const currentErrors = context.getError(context.path);
  const message = args?.message || "Số điện thoại không hợp lệ";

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

### Đăng ký custom command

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

### Sử dụng trong schema

```typescript
const schema = {
  rows: [{
    fields: [{
      type: "input",
      path: "phone",
      label: "Số điện thoại",
      events: [
        { key: "trim" },
        { key: "validatePhone", trigger: "blur" },
        { key: "validateRequired", trigger: "submit" },
      ],
      validationMessages: {
        validateRequired: "Vui lòng nhập số điện thoại",
      },
    }],
  }],
  commands: [
    { key: "autoFill", args: { template: { country: "VN" } } },
  ],
};
```

## Tích hợp với React (form-engine)

`form-engine` là React adapter cho `form-core`:

```tsx
import { initializeFormEngine, FormEngineRenderer } from "./form-engine";

// Gọi 1 lần — bao gồm initializeFormCore() + đăng ký React components
initializeFormEngine();

function MyForm() {
  const [data, setData] = useState({});
  const [errors, setErrors] = useState({});

  return (
    <FormEngineRenderer
      data={data}
      errors={errors}
      schema={mySchema}
      onChange={setData}
      onError={setErrors}
    />
  );
}
```

## Unit Tests

```bash
npm test         # Chạy tất cả tests
npm run test:watch  # Watch mode
```

**111 tests** covering:
- Utils (23) — deepClone, getValueByPath, setValueByPath, isEmpty
- Registry (14) — event + command registry
- Validation (23) — all 5 validators
- Transforms (20) — all 6 transforms
- Commands (10) — all 9 commands
- API (21) — StateAccessor, event pipeline, command execution

## StateAccessor Pattern

`StateAccessor` là interface trừu tượng giúp form-core không phụ thuộc vào framework:

```typescript
interface StateAccessor {
  getData: () => Record<string, any>;
  getErrors: () => Record<string, string[]>;
  getSchema: () => any;
}
```

Mỗi framework adapter chỉ cần implement interface này:

| Framework | Implementation |
|-----------|---------------|
| **React** | `useRef` + `StateAccessor` wrapper (xem `useFormEngine.ts`) |
| **Vue** | `reactive()` → `StateAccessor` wrapper |
| **Vanilla JS** | Plain object → `StateAccessor` |
