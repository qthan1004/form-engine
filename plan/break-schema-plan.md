# Implementation Plan: Schema Separation (Option B)

## Nguyên tắc

1. **`schema`** = flat object, key = path → chứa toàn bộ field logic
2. **`layoutSchema`** = cây đệ quy, chỉ vẽ → không tác động field
3. **Field không biết layout** → chỉ nằm đúng nơi được setup

---

## Phase 1: Types (form-core/types/schema.ts)

### 1.1 Thêm `LayoutNode`

```typescript
interface LayoutNode {
  type: "section" | "row" | "column" | "field";
  field?: string;           // path reference (chỉ khi type = "field")
  label?: string;           // section label
  className?: string;       // CSS class
  options?: Record<string, any>;  // padding, spacing, direction...
  elements?: LayoutNode[];  // children
}
```

### 1.2 Thêm `FieldSchemaMap`

```typescript
type FieldSchemaMap = Record<string, FieldSchema>;
```

> [!IMPORTANT]
> `FieldSchema.path` không còn bắt buộc — key trong map chính là path.
> Giữ lại `path` như optional để backward-compatible, nhưng engine sẽ ưu tiên key.

### 1.3 Cập nhật [FormSchema](file:///home/administrator/back%20up/Form%20builder/form-engine-demo/src/form-core/types/schema.ts#113-126)

```typescript
interface FormSchema {
  metadata?: { title?: string; description?: string };
  fields: FieldSchemaMap;
  layout: LayoutNode;
  commands?: CommandDefinition[];
}
```

### 1.4 Deprecate

- [RowSchema](file:///home/administrator/back%20up/Form%20builder/form-engine-demo/src/form-core/types/schema.ts#102-109) → deprecate (vẫn giữ export nhưng đánh dấu `@deprecated`)
- `FormSchema.rows` → thay bằng `FormSchema.layout`

---

## Phase 1.5: Schema & Layout Validation (form-core/validation/validateFormSchema.ts)

> [!NOTE]
> **Approach: Manual validation** (không dùng AJV). Zero dependency, code nhỏ gọn, dễ customize message. Migrate sang AJV sau nếu cần.

### Return type

```typescript
interface SchemaValidationResult {
  valid: boolean;
  errors: SchemaError[];      // → block render
  softErrors: SchemaError[];  // → render inline message tại ô đó
  warnings: SchemaError[];    // → log console
}

type SchemaError = { code: string; message: string; path?: string };
```

### `validateFieldsMap(fields)` — validate shape từng field

```typescript
for (const [key, field] of Object.entries(fields)) {
  if (!field || typeof field !== "object") → error INVALID_FIELD_SHAPE
  if (!field.type || typeof field.type !== "string") → error FIELD_MISSING_TYPE
  if (field.events !== undefined && !Array.isArray(field.events)) → error INVALID_FIELD_EVENTS
  if (field.options !== undefined && !Array.isArray(field.options)) → error INVALID_FIELD_OPTIONS
  if (field.conditions !== undefined && typeof field.conditions !== "object") → error INVALID_FIELD_CONDITIONS
}
```

### `validateLayoutNode(node, depth)` — validate recursive layout tree

```typescript
const VALID_NODE_TYPES = ["section", "row", "column", "field"];
const MAX_DEPTH = 10;

function validateLayoutNode(node, fields, depth = 0) {
  if (!node || typeof node !== "object") → error INVALID_LAYOUT_NODE
  if (!VALID_NODE_TYPES.includes(node.type)) → error INVALID_NODE_TYPE
  if (depth > MAX_DEPTH) → warning DEEP_NESTING

  if (node.type === "field") {
    if (!node.field || typeof node.field !== "string") → error MISSING_FIELD_PROP
    if (!fields[node.field]) → softError ORPHAN_FIELD_REF
    if (node.elements) → warning FIELD_NODE_HAS_ELEMENTS
  } else {
    if (node.elements !== undefined && !Array.isArray(node.elements)) → error INVALID_ELEMENTS
    node.elements?.forEach(child => validateLayoutNode(child, fields, depth + 1))
  }
}
```

### Error levels

| Level | Xử lý |
|-------|--------|
| **error** | Block render — hiện error boundary (dev) hoặc console.error + fallback (prod) |
| **softError** (`ORPHAN_FIELD_REF`) | Render inline message *"⚠ Field 'xxx' chưa được khai báo"* tại vị trí đó, các field khác vẫn render bình thường |
| **warning** | Log console, vẫn render |

> [!IMPORTANT]
> **Field có trong `schema.fields` nhưng không xuất hiện trong `layout`** → **không care**. Đây là hành vi hợp lệ.

### Nơi gọi

1. `FormEngineRenderer` — `useMemo(() => validateFormSchema(schema), [schema])` trước render
2. `createConditionalFields(schema)` — optional guard
3. `validateAll` command — guard đầu hàm

---

## Phase 2: Renderer (form-engine/components/FormEngineRenderer.tsx)

### 2.1 Recursive `renderNode` (with defensive guards)

```typescript
const renderNode = (node: LayoutNode, index: number): React.ReactNode => {
  if (!node || !node.type) return null; // guard

  switch (node.type) {
    case "field": {
      // Soft error: field ref không tồn tại → hiện inline message, KHÔNG crash
      if (!node.field || !schema.fields[node.field]) {
        return (
          <div key={index} className="form-field-missing">
            ⚠ Field "{node.field ?? '(empty)'}" chưa được khai báo
          </div>
        );
      }
      const fieldSchema = schema.fields[node.field];
      return renderField({ ...fieldSchema, path: node.field }, index);
    }
    case "row":
      return (
        <div key={index} className={`form-row ${node.className || ""}`}>
          {Array.isArray(node.elements) && node.elements.map((child, i) => renderNode(child, i))}
        </div>
      );
    case "column":
      return (
        <div key={index} className={`form-column ${node.className || ""}`}>
          {Array.isArray(node.elements) && node.elements.map((child, i) => renderNode(child, i))}
        </div>
      );
    case "section":
      return (
        <div key={index} className={`form-section ${node.className || ""}`}>
          {node.label && <h3>{node.label}</h3>}
          {Array.isArray(node.elements) && node.elements.map((child, i) => renderNode(child, i))}
        </div>
      );
    default:
      console.warn(`Unknown layout node type: "${node.type}"`);
      return null;
  }
};
```

### 2.2 Cập nhật JSX gốc

```typescript
// Trước: schema.rows.map(...)
// Sau:
return (
  <div className="form-engine">
    {renderNode(schema.layout, 0)}
  </div>
);
```

### 2.3 Cập nhật `FormEngineProps`

```typescript
interface FormEngineProps {
  schema: FormSchema;   // chứa cả fields + layout
  data: Record<string, any>;
  errors: Record<string, string[]>;
  onChange: (data) => void;
  onError: (errors) => void;
}
```

---

## Phase 3: Commands (form-core/builtins/commands/validateAll.ts)

### Trước
```typescript
schema.rows.forEach(row => row.fields.forEach(field => ...));
```

### Sau
```typescript
Object.entries(schema.fields).forEach(([path, field]) => {
  const fieldWithPath = { ...field, path };
  // validate...
});
```

---

## Phase 4: Plugins

### 4.1 conditional-fields

**Trước:** duyệt `schema.rows[].fields[]` để build field index.
**Sau:** duyệt `schema.fields` (đã là flat map).

```typescript
// Trước
for (const row of schema.rows) {
  for (const field of row.fields) {
    fieldIndex[field.path] = field;
  }
}

// Sau
for (const [path, field] of Object.entries(schema.fields)) {
  fieldIndex[path] = { ...field, path };
}
```

### 4.2 hydration / dirty-tracking

Không bị ảnh hưởng — chúng làm việc với `data` object, không đọc schema structure.

---

## Phase 5: Core API (form-core/api.ts)

### [executeEvents](file:///home/administrator/back%20up/Form%20builder/form-engine-demo/src/form-core/api.ts#94-185)

Không cần thay đổi signature — đã nhận `field: FieldSchema`.
Caller (renderer) chỉ cần map key → `{ ...schema.fields[key], path: key }` rồi truyền vào.

### [executeCommand](file:///home/administrator/back%20up/Form%20builder/form-engine-demo/src/form-core/api.ts#186-242) / CommandContext

`context.schema` sẽ là [FormSchema](file:///home/administrator/back%20up/Form%20builder/form-engine-demo/src/form-core/types/schema.ts#113-126) mới (chứa `fields` + `layout`).
Các command đọc `context.schema.fields` thay vì `context.schema.rows`.

---

## Phase 6: Migration example-profile.tsx

### Trước: 3 schemas + 3 data + 3 errors + JSX layout

### Sau: 1 schema + 1 data + 1 errors

```typescript
const profileSchema: FormSchema = {
  metadata: { title: "User Profile" },
  fields: {
    username:      { type: "input",  label: "Username", events: [...] },
    fullName:      { type: "input",  label: "Full Name" },
    email:         { type: "email",  label: "Email", events: [...] },
    phone:         { type: "input",  label: "Phone" },
    dateOfBirth:   { type: "input",  label: "Date of Birth" },
    gender:        { type: "select", label: "Gender", options: [...] },
    bankName:      { type: "select", label: "Bank Name", options: [...] },
    accountNumber: { type: "input",  label: "Account Number" },
  },
  layout: {
    type: "row",
    elements: [
      { type: "column", className: "profile-left", elements: [
        { type: "section", label: "Basic Info", elements: [
          { type: "row", elements: [
            { type: "field", field: "username" },
            { type: "field", field: "fullName" },
          ]},
        ]},
      ]},
      { type: "column", className: "profile-right", elements: [
        { type: "section", label: "Bank", elements: [
          { type: "field", field: "bankName" },
          { type: "field", field: "accountNumber" },
        ]},
      ]},
    ],
  },
};

// 1 state cho cả form
const [data, setData] = useState({});
const [errors, setErrors] = useState({});

<FormEngineRenderer schema={profileSchema} data={data} errors={errors} ... />
```

---

## Command & Plugin Compatibility Matrix

### Commands

| Command | Đọc `schema`? | Cần sửa? | Chi tiết |
|---------|:-:|:-:|----------|
| `validateAll` | ✅ `schema.rows` | ❌ **CẦN SỬA** | `schema.rows.forEach(...)` → `Object.entries(schema.fields)` |
| `submit` | ❌ | ✅ Safe | Chỉ gọi `executeCommand("validateAll")` + check `context.errors` |
| `clearForm` / `resetForm` | ❌ | ✅ Safe | `setData({})` + `setErrors({})` |
| `loadData` / `mergeData` | ❌ | ✅ Safe | Chỉ thao tác `data` |
| `setValue` / `setError` | ❌ | ✅ Safe | Thao tác theo `path` |

### Plugins

| Plugin | Đọc `schema`? | Cần sửa? | Chi tiết |
|--------|:-:|:-:|----------|
| `conditional-fields` | ✅ `schema.rows` | ❌ **CẦN SỬA** | `indexSchema()` duyệt `s.rows` → đổi sang `Object.entries(s.fields)` |
| `dirty-tracking` | ❌ | ✅ Safe | Làm việc với `data` qua `accessor.getData()` |
| `hydration` | ❌ | ✅ Safe | Làm việc với `data/errors` qua setters |

### Validators & Transforms

| Loại | Cần sửa? | Chi tiết |
|------|:-:|----------|
| 8 Validators | ✅ Safe | Event handlers — nhận `EventContext`, không đọc schema structure |
| 6 Transforms | ✅ Safe | Transform `value`, không đọc schema structure |

### Core API

| Module | Cần sửa? | Chi tiết |
|--------|:-:|----------|
| `executeEvents` | ✅ Safe | Nhận `FieldSchema` trực tiếp |
| `executeCommand` | ⚠️ Review | `CommandContext.schema` phải là schema mới |
| `StateAccessor.getSchema()` | ⚠️ Review | Phải trả về `FormSchema` mới (chứa `fields` + `layout`) |

---

## Checklist

- [ ] Phase 1: Types (`LayoutNode`, `FieldSchemaMap`, update `FormSchema`)
- [ ] Phase 1.5: Schema Validation (`validateFormSchema()` + `validateFieldsMap()` + `validateLayoutNode()`)
- [ ] Phase 2: Renderer (recursive `renderNode` + defensive guards + inline soft error)
- [ ] Phase 3: `validateAll` command (duyệt `schema.fields`)
- [ ] Phase 4: `conditional-fields` plugin (duyệt `schema.fields`)
- [ ] Phase 5: Core API review (`StateAccessor.getSchema()`, `CommandContext.schema`)
- [ ] Phase 6: Migrate `example-profile.tsx`
- [ ] Phase 7: Unit tests cho `validateFormSchema`
- [ ] Phase 8: Verify commands & plugins compatibility
- [ ] Phase 9: Verify — `npm run dev` + test browser

---

## Verification

1. `npm run dev` — không có lỗi compile
2. Profile form render đúng layout (2 cột, sections)
3. Validation hoạt động (required, email)
4. Conditional fields hoạt động (ẩn/hiện theo employment type)
5. Dirty tracking vẫn đúng
6. Custom validation messages vẫn được inject từ schema
7. Schema validation:
   - Schema hợp lệ → render bình thường
   - Layout ref field không tồn tại → hiện inline warning, các field khác vẫn render
   - `schema.fields`/`schema.layout` thiếu → block render + error message
   - Field có trong `schema.fields` nhưng không trong `layout` → không lỗi
8. Commands & Plugins:
   - `validateAll` duyệt `schema.fields` thay `schema.rows`
   - `conditional-fields` index từ `schema.fields`
   - `submit`, `formCommands`, `dirty-tracking`, `hydration` hoạt động bình thường
   - Chạy toàn bộ existing tests: `npx vitest run`
