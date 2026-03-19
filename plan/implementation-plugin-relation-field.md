# Field Dependencies Plugin — v2

## Vấn đề hiện tại

[example-relationships.tsx](file:///home/administrator/back%20up/Form%20builder/form-engine-demo/src/form-engine/examples/example-relationships.tsx) hard-code dependency country→city với `useEffect`/`useMemo`/`previousCountry` (~70 dòng). Cần plugin khai báo dependencies trong schema.

## 3 Edge Cases Quan Trọng

### 1. Async Options (API fetch)

**Vấn đề:** Options fetch từ API → ban đầu `options = []`, sau 1 lúc mới có data. `filterOptions.mapping` reference values chưa tồn tại.

**Giải pháp: `filterOptions` chỉ filter, KHÔNG tạo options.**

```
Luồng: Schema khai báo options: [] (rỗng)
       → Component fetch API → setOptions([...apiData])
       → Plugin chỉ filter từ options HIỆN CÓ theo mapping
       → Options rỗng? → plugin trả về [] (không crash)
       → Options load xong? → React re-render → plugin filter lại
```

Plugin **không quan tâm** options từ đâu (static hay API). Nó chỉ filter set options hiện tại. Nếu options rỗng → kết quả filter cũng rỗng → OK.

> [!IMPORTANT]
> Plugin hỗ trợ 2 mode:
> - `filterOptions.mapping`: key → allowed values (filter từ existing options)
> - `filterOptions.source`: async callback [(sourceValue) => Promise<Option[]>](file:///home/administrator/back%20up/Form%20builder/form-engine-demo/src/form-core/api.ts#36-43) (load toàn bộ options mới)

### 2. Hydration (Load Data vào Form)

**Vấn đề:** [hydrate({ country: "us", city: "New York" })](file:///home/administrator/back%20up/Form%20builder/form-engine-demo/src/form-engine/plugins/hydration/index.ts#179-201) → plugin phải resolve dependencies SAU hydration, KHÔNG clear city.

**Giải pháp: Phân biệt `user change` vs `hydration`.**

```
hydrate() emit "form:hydrate" event
  → field-deps plugin LISTENS to "form:hydrate"
  → chỉ resolve options/disabled/placeholder (display logic)
  → KHÔNG trigger clearOnChange (vì không phải user thay đổi)
  → dirty-tracking cũng reset baseline (đã có sẵn)
```

```ts
// Trong plugin install():
api.on("form:hydrate", (newData) => {
  // Resolve all dependencies with hydrated data
  // BUT skip clearOnChange — this is not a user action
  resolveAll(newData, { skipClear: true });
});
```

### 3. Dirty Tracking

**Vấn đề:** Hydration load `{ country: "us", city: "New York" }`. Plugin resolve dependencies → city giữ nguyên "New York". Dirty-tracking KHÔNG nên mark city là dirty.

**Giải pháp: Plugin phân biệt nguồn thay đổi bằng event source.**

| Nguồn | clearOnChange | Dirty? |
|-------|:---:|:---:|
| User thay đổi source field | ✅ Clear dependent | ✅ Mark dirty |
| `hydration.hydrate(data)` | ❌ Không clear | ❌ Không dirty |
| `hydration.reset()` | ❌ Không clear | ❌ Reset dirty |
| `form:clear` | ❌ Không clear | ❌ Reset dirty |

**Cơ chế:** Plugin dùng flag `_isHydrating` hoặc listen event type để quyết định.

```ts
// handleChange chỉ được gọi từ user interaction
handleChange(sourcePath, newValue) {
  // Clear dependent fields → EMIT "dep:change" event
  // dirty-tracking.trackChange() chạy bình thường
}

// hydration → event listener, KHÔNG gọi handleChange
api.on("form:hydrate", () => { /* resolve only, no clear */ });
```

## Sơ đồ Plugin Interaction

```mermaid
sequenceDiagram
    participant User
    participant Renderer
    participant FieldDeps as field-dependencies
    participant Hydration as hydration
    participant DirtyTrack as dirty-tracking

    Note over User,DirtyTrack: Case 1: User changes country

    User->>Renderer: onChange("country", "us")
    Renderer->>FieldDeps: handleChange("country", "us")
    FieldDeps->>FieldDeps: clearOnChange → clear "city"
    FieldDeps->>FieldDeps: resolve("city") → filter options
    FieldDeps->>Renderer: emit "dep:resolved"
    Renderer->>DirtyTrack: trackChange("country", "us")
    DirtyTrack->>DirtyTrack: mark country dirty ✅
    Note over DirtyTrack: city cleared by plugin = dirty ✅

    Note over User,DirtyTrack: Case 2: Hydration loads data

    Hydration->>Hydration: hydrate({country:"us", city:"NY"})
    Hydration-->>FieldDeps: emit "form:hydrate"
    FieldDeps->>FieldDeps: resolveAll(data, skipClear)
    FieldDeps->>FieldDeps: resolve("city") → filter options OK
    FieldDeps->>FieldDeps: NO clearOnChange
    Hydration-->>DirtyTrack: emit "form:hydrate"
    DirtyTrack->>DirtyTrack: reset baseline, dirtyMap = {}
    Note over DirtyTrack: city NOT dirty ✅
```

## Proposed Changes

### Schema Types

#### [MODIFY] [schema.ts](file:///home/administrator/back%20up/Form%20builder/form-engine-demo/src/form-core/types/schema.ts)

Thêm `FieldDependency` interface + `dependencies` key vào [SchemaNode](file:///home/administrator/back%20up/Form%20builder/form-engine-demo/src/form-core/types/schema.ts#68-119):

```ts
export interface FieldDependency {
  /** Field path to watch */
  watch: string;

  /** Filter options: static mapping hoặc async source */
  filterOptions?: {
    /** Map: sourceValue → allowed optionValues (filter existing) */
    mapping?: Record<string, any[]>;
    /** Async: load options hoàn toàn mới */
    source?: (sourceValue: any) => Promise<Array<{ label: string; value: any }>>;
  };

  /** Auto-set value based on source value */
  setValue?: {
    mapping: Record<string, any>;
    fallback?: any;
  };

  /** Clear dependent value when source changes (USER interaction only) */
  clearOnChange?: boolean;

  /** Disable when source is empty */
  disableWhenEmpty?: boolean;

  /** Placeholder when source is empty */
  emptyPlaceholder?: string;
}
```

Thêm key vào [SchemaNode](file:///home/administrator/back%20up/Form%20builder/form-engine-demo/src/form-core/types/schema.ts#68-119) và [FieldSchema](file:///home/administrator/back%20up/Form%20builder/form-engine-demo/src/form-core/types/schema.ts#171-211):
```ts
dependencies?: FieldDependency;
```

---

### Plugin Implementation

#### [NEW] [field-dependencies/index.ts](file:///home/administrator/back%20up/Form%20builder/form-engine-demo/src/form-engine/plugins/field-dependencies/index.ts)

~250 lines. Key design:
- [install()](file:///home/administrator/back%20up/Form%20builder/form-engine-demo/src/form-engine/plugins/conditional-fields/index.ts#167-171) — listen `form:hydrate`, `form:reset`, `form:clear`
- `handleChange(path, value)` — called by renderer on user change ONLY
- `resolve(path, data)` — compute overrides cho 1 field
- `resolveAll(data)` — compute tất cả
- Internal `_isHydrating` flag tránh clear on hydration

---

### Plugin Barrel

#### [MODIFY] [plugins/index.ts](file:///home/administrator/back%20up/Form%20builder/form-engine-demo/src/form-engine/plugins/index.ts)

Export `field-dependencies`.

---

### Renderer

#### [MODIFY] [FormEngineRenderer.tsx](file:///home/administrator/back%20up/Form%20builder/form-engine-demo/src/form-engine/components/FormEngineRenderer.tsx)

- Khi field change: gọi `deps.handleChange(path, value)`
- Khi render field: merge `deps.resolve(path, data)` vào field props

---

### Example

#### [MODIFY] [example-relationships.tsx](file:///home/administrator/back%20up/Form%20builder/form-engine-demo/src/form-engine/examples/example-relationships.tsx)

Xóa hard-code (~70 lines), khai báo `dependencies` trong schema.

---

### Tests

#### [NEW] [field-dependencies.test.ts](file:///home/administrator/back%20up/Form%20builder/form-engine-demo/src/form-engine/__tests__/field-dependencies.test.ts)

Test cases:
1. `filterOptions.mapping` — filter đúng options
2. `clearOnChange` — clear dependent khi user thay đổi source
3. **Hydration → KHÔNG clear**, chỉ resolve
4. **Dirty-tracking → hydrated fields NOT dirty**
5. `disableWhenEmpty` — disable khi source trống
6. Options rỗng (async chưa load) → trả []
7. `filterOptions.source` — async options loader
8. Multiple deps + chained deps (A→B→C)

## Verification Plan

### Automated Tests
```bash
npx vitest run src/form-engine/__tests__/field-dependencies.test.ts
npx vitest run  # full suite
npx tsc --noEmit
```

### E2E Browser
- Country→City cascade: select → filter → select
- Change country → city resets + options change
- No country → city disabled
- Hydrate data → city shows correctly, NOT dirty
