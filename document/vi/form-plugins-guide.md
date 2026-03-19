# form-plugins — Hướng dẫn sử dụng

> Thư viện plugin độc lập cho form-engine. Chỉ phụ thuộc form-core + utils.

## Tổng quan

`form-plugins` chứa các plugin per-instance mở rộng hành vi của form. Mỗi plugin được tạo qua factory function và cài đặt vào form instance. Các plugin **không phụ thuộc framework** — hoạt động với bất kỳ adapter nào (React, Vue, ...).

## Kiến trúc

```
form-plugins/
├── types.ts                    ← FormEnginePlugin interface
├── hydration/index.ts          ← Plugin hydration (load data, reset, dirty, touched)
├── dirty-tracking/index.ts     ← Plugin theo dõi thay đổi
├── conditional-fields/index.ts ← Điều kiện ẩn/hiện/disabled/required
├── field-dependencies/index.ts ← Phụ thuộc giữa các field
├── __tests__/                  ← Unit tests
└── index.ts                    ← Barrel export
```

## Plugin Interface

Tất cả plugin implement `FormEnginePlugin`:

```typescript
interface FormEnginePlugin {
  name: string;
  install: (
    api: FormEngineAPI,
    accessor: StateAccessor,
    setData: SetDataFn,
    setErrors: SetErrorsFn,
  ) => void;
}
```

---

## Hydration Plugin

Quản lý việc load data (chế độ edit/update), theo dõi dirty/touched, reset và clear.

### Cách dùng

```typescript
import { createHydrationPlugin } from "./form-plugins";

const hydration = createHydrationPlugin();

// Sau khi install (useFormEngine tự làm):
hydration.hydrate(apiData);         // Load data từ API
hydration.isDirty("email");         // Kiểm tra field có thay đổi
hydration.getDirtyFields();         // ["email", "name"]
hydration.isTouched("email");       // Kiểm tra field đã tương tác
hydration.markTouched("email");     // Đánh dấu đã tương tác
hydration.reset();                  // Reset về giá trị ban đầu
hydration.clearAll();               // Xóa tất cả
```

### API

| Phương thức | Mô tả |
|-------------|--------|
| `hydrate(data)` | Load data: thay giá trị → reset lỗi → reset touched → snapshot |
| `reset()` | Khôi phục về giá trị ban đầu, xóa lỗi/touched/dirty |
| `clearAll()` | Xóa toàn bộ state |
| `setInitialValues(data)` | Đặt baseline cho dirty comparison |
| `getInitialValues()` | Lấy snapshot giá trị ban đầu |
| `isDirty(path?)` | Kiểm tra dirty (field hoặc toàn form) |
| `getDirtyFields()` | Lấy danh sách field paths bị dirty |
| `isTouched(path?)` | Kiểm tra touched |
| `markTouched(path)` | Đánh dấu field đã tương tác |
| `getTouchedFields()` | Lấy danh sách field paths đã touched |

### Events phát ra

| Event | Khi nào | Data |
|-------|---------|------|
| `form:hydrate` | Sau hydrate() | `newData` |
| `form:reset` | Sau reset() | `initialValues` |
| `form:clear` | Sau clearAll() | — |

---

## Dirty Tracking Plugin

Theo dõi thay đổi độc lập (nhẹ hơn hydration nếu không cần full lifecycle).

### Cách dùng

```typescript
import { createDirtyTracking } from "./form-plugins";

const dirty = createDirtyTracking();

// Sau khi install:
dirty.trackChange("email", "new@email.com");
dirty.isDirty("email");       // true
dirty.isDirtyForm();           // true
dirty.getDirtyFields();        // ["email"]
dirty.getDirtyMap();           // { email: true, name: false }
dirty.resetSnapshot();         // Data hiện tại trở thành baseline mới
dirty.clear();                 // Xóa toàn bộ tracking
```

### Events lắng nghe

| Event | Hành vi |
|-------|---------|
| `form:hydrate` | Reset baseline với data mới |
| `form:reset` | Reset baseline với data khôi phục |
| `form:clear` | Xóa snapshot và dirty map |

---

## Conditional Fields Plugin

Đánh giá `conditions` trong FieldSchema để tính toán trạng thái ẩn/hiện, disabled, required.

### Cấu hình Schema

```typescript
const schema = {
  rows: [{
    fields: [{
      type: "input",
      path: "companyName",
      conditions: {
        visible: { field: "employmentType", eq: "employed" },
        disabled: { field: "status", eq: "locked" },
        required: { field: "employmentType", eq: "employed" },
      },
    }],
  }],
};
```

### Toán tử hỗ trợ

| Toán tử | Mô tả | Ví dụ |
|---------|--------|-------|
| `eq` | Bằng | `{ field: "type", eq: "admin" }` |
| `neq` | Không bằng | `{ field: "type", neq: "guest" }` |
| `in` | Giá trị trong mảng | `{ field: "role", in: ["admin", "editor"] }` |
| `notIn` | Giá trị không trong mảng | `{ field: "role", notIn: ["guest"] }` |
| `empty` | Giá trị rỗng | `{ field: "name", empty: true }` |
| `notEmpty` | Giá trị không rỗng | `{ field: "name", notEmpty: true }` |

### Cách dùng

```typescript
import { createConditionalFields } from "./form-plugins";

const conditional = createConditionalFields(schema);

// Kiểm tra từng field:
conditional.isHidden("companyName", formData);   // true/false
conditional.isDisabled("companyName", formData);  // true/false
conditional.isRequired("companyName", formData);  // true/false

// Đánh giá tất cả:
const stateMap = conditional.evaluate(formData);
// { companyName: { hidden: false, disabled: true, required: true } }
```

---

## Field Dependencies Plugin

Xử lý phụ thuộc khai báo giữa các field: lọc options, xóa giá trị, tự động set giá trị.

### Cấu hình Schema

```typescript
const schema = {
  rows: [{
    fields: [{
      type: "select",
      path: "city",
      options: [...allCities],
      dependencies: {
        watch: "country",
        filterOptions: {
          mapping: { us: ["ny", "la"], uk: ["london"] },
        },
        clearOnChange: true,
        disableWhenEmpty: true,
        emptyPlaceholder: "Chọn quốc gia trước",
      },
    }],
  }],
};
```

### Tính năng

| Tính năng | Mô tả |
|-----------|--------|
| `filterOptions.mapping` | Lọc options theo giá trị field nguồn |
| `filterOptions.source` | Async callback load options |
| `clearOnChange` | Xóa giá trị dependent khi nguồn thay đổi (chỉ user interaction) |
| `setValue` | Tự động set giá trị từ mapping |
| `disableWhenEmpty` | Vô hiệu hóa khi nguồn rỗng |
| `emptyPlaceholder` | Hiện placeholder khi nguồn rỗng |

### Phối hợp Plugin

Plugin phân biệt giữa **user thay đổi** và **hydration**:

| Nguồn | clearOnChange | Dirty? |
|--------|:---:|:---:|
| User thay đổi field nguồn | ✅ Xóa | ✅ Đánh dấu dirty |
| `hydration.hydrate(data)` | ❌ Không xóa | ❌ Không dirty |
| `hydration.reset()` | ❌ Không xóa | ❌ Reset dirty |

### Cách dùng

```typescript
import { createFieldDependencies } from "./form-plugins";

const deps = createFieldDependencies(schema);

// Khi user thay đổi:
const modified = deps.handleChange("country", "us", formData);
// → ["city"] (paths đã bị thay đổi)

// Khi render:
const overrides = deps.resolve("city", formData);
// → { options: [...filtered], disabled: false }

// Kiểm tra dependencies:
deps.hasDependents("country"); // true
deps.getDependents("country"); // ["city"]
```
