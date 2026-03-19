# form-core — Hướng dẫn sử dụng

> Core engine xử lý form, không phụ thuộc framework. Zero dependencies.

## Tổng quan

`form-core` chứa toàn bộ logic xử lý form: **quản lý state**, **event pipeline**, **validation**, **commands**, và **plugin system** — hoàn toàn không phụ thuộc vào bất kỳ UI framework nào (React, Vue, Angular...).

## Kiến trúc

```
form-core/
├── types/                    ← Định nghĩa TypeScript types
│   ├── schema.ts             ← FormSchema, FieldSchema, RowSchema
│   ├── events.ts             ← EventContext, EventHandler, EventDefinition
│   ├── commands.ts           ← CommandContext, CommandHandler
│   ├── api.ts                ← FormEngineAPI, StateAccessor
│   └── state.ts              ← FormState, FormPlugin
├── registry/
│   ├── events.ts             ← Registry cho event handlers
│   └── commands.ts           ← Registry cho command handlers
├── builtins/
│   ├── constants/            ← Validation messages & patterns
│   ├── validation/           ← validateRequired, validateEmail, ...
│   ├── transforms/           ← trim, lowercase, uppercase, toNumber, format, ...
│   └── commands/             ← clearForm, resetForm, loadData, validateAll, submit, ...
├── validation/               ← Schema validation (validateFormSchema)
├── api.ts                    ← createFormEngineAPI() — factory chính
└── index.ts                  ← Entry point
```

## Bắt đầu nhanh

### 1. Khởi tạo

```typescript
import { initializeFormCore, createFormEngineAPI } from "./form-core";

// Gọi 1 lần khi app khởi động
initializeFormCore();
```

### 2. Tạo API với StateAccessor

```typescript
// State container — có thể là React state, Vue reactive, hoặc plain object
let data: Record<string, any> = {};
let errors: Record<string, string[]> = {};
const schema = { rows: [/* ... */] };

// StateAccessor — interface trừu tượng để đọc state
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

// Chạy event pipeline
const trimmed = await api.executeEvents(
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

## Tham chiếu API

### `initializeFormCore()`

Đăng ký tất cả built-in events và commands. Gọi **1 lần duy nhất**.

### `createFormEngineAPI(accessor, setData, setErrors)`

| Tham số | Kiểu | Mô tả |
|---------|------|--------|
| `accessor` | `StateAccessor` | Object với `getData()`, `getErrors()`, `getSchema()` |
| `setData` | `(data) => void` | Callback cập nhật data |
| `setErrors` | `(errors) => void` | Callback cập nhật errors |

### Các phương thức FormEngineAPI

| Phương thức | Mô tả |
|-------------|--------|
| `getValue(path)` | Lấy giá trị tại path (dot notation) |
| `setValue(path, value)` | Cập nhật giá trị |
| `getError(path)` | Lấy danh sách lỗi tại path |
| `setError(path, errors)` | Cập nhật lỗi |
| `getData()` | Deep clone snapshot toàn bộ data |
| `getErrors()` | Deep clone snapshot toàn bộ errors |
| `executeEvents(events, path, value, field)` | Chạy event pipeline tuần tự |
| `executeCommand(key, payload?)` | Thực thi command đã đăng ký |
| `on(event, handler)` | Đăng ký lắng nghe event |
| `emit(event, ...args)` | Phát event |

## Built-in Events

### Validators

| Key | Mô tả | Args |
|-----|--------|------|
| `validateRequired` | Kiểm tra giá trị không rỗng | `{ message?: string }` |
| `validateEmail` | Kiểm tra định dạng email | `{ message?: string }` |
| `validateMinLength` | Kiểm tra độ dài tối thiểu | `{ minLength: number, message?: string }` |
| `validateMaxLength` | Kiểm tra độ dài tối đa | `{ max: number, message?: string }` |
| `validateRange` | Kiểm tra giá trị trong khoảng | `{ min: number, max: number, message?: string }` |
| `validateNumber` | Kiểm tra giá trị là số | `{ message?: string }` |
| `validatePattern` | Kiểm tra giá trị khớp regex | `{ pattern: string, message?: string }` |
| `validateUrl` | Kiểm tra định dạng URL | `{ message?: string }` |
| `validateMatch` | Kiểm tra 2 field giống nhau | `{ matchField: string, message?: string }` |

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

## StateAccessor Pattern

`StateAccessor` là interface trừu tượng giúp form-core **không phụ thuộc framework**:

```typescript
interface StateAccessor {
  getData: () => Record<string, any>;
  getErrors: () => Record<string, string[]>;
  getSchema: () => any;
}
```

| Framework | Cách implement |
|-----------|---------------|
| **React** | `useRef` + StateAccessor wrapper |
| **Vue** | `reactive()` → StateAccessor wrapper |
| **Vanilla JS** | Plain object → StateAccessor |
