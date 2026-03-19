# Form Engine -- Architecture v2 Proposal

------------------------------------------------------------------------

# 1. Mục tiêu

-   Giữ core nhỏ, không over-engineer
-   Có khả năng mở rộng qua plugin
-   Có lifecycle rõ ràng (init / hydrate / reset / submit)
-   Có schema validation 2 cấp (fatal + recoverable)
-   Hỗ trợ touched / dirty tracking đúng chuẩn
-   Có clearAll để đồng bộ dữ liệu trong/ngoài
-   Không ép mọi form phải dùng full command pipeline

------------------------------------------------------------------------

# 2. Kiến trúc tổng thể

FormEngine │ ├── Core (Minimal) │ ├── State Manager │ ├── Basic Commands
│ ├── Schema Validator │ ├── Registry (component / validator) │ └──
Public API │ ├── Plugins (Optional) │ ├── HydrationPlugin │ ├──
PipelinePlugin │ ├── RelationPlugin │ ├── AsyncMetaPlugin │ ├──
DirtyTrackingPlugin │ └── DevToolsPlugin

Core chỉ giữ những thứ bắt buộc. Mọi logic phức tạp đều được inject qua
plugin.

------------------------------------------------------------------------

# 3. Core Design (Minimal Mode)

## 3.1 Core Responsibilities

Core chỉ xử lý:

-   change(field, value)
-   validate(field)
-   validateAll()
-   submit()
-   reset()
-   clearAll()
-   getState()

Không có pipeline mặc định.

------------------------------------------------------------------------

## 3.2 State Model

``` ts
interface FormState {
  values: Record<string, any>
  errors: Record<string, string[]>
  touched: Record<string, boolean>
  dirty: Record<string, boolean>
  isValid: boolean
  initialValues: Record<string, any>
}
```

Ý nghĩa:

-   touched → field đã từng tương tác (focus/blur/change)
-   dirty → value khác initialValues
-   isValid → derive từ errors
-   initialValues → dùng cho reset & dirty check

------------------------------------------------------------------------

# 4. Schema Validation (2 Level)

## 4.1 Structural Validation (Fatal)

Block render nếu sai:

-   Duplicate field key
-   Layout reference field không tồn tại
-   Circular relation
-   Invalid layout tree
-   Missing required schema properties

Return:

``` ts
{
  fatal: true,
  structuralErrors: string[]
}
```

Nếu fatal = true → không mount form.

------------------------------------------------------------------------

## 4.2 Recoverable Validation (Soft Error)

Không crash, chỉ degrade UI:

-   Component không tồn tại
-   Validator không tồn tại
-   Relation target không tồn tại
-   Async loader sai format

Field sẽ render fallback:

⚠ Field "country" Component "SelectBoxX" not registered

------------------------------------------------------------------------

# 5. Plugin System

## 5.1 Plugin Interface

``` ts
interface FormPlugin {
  name: string
  extendCommands?: Record<string, CommandHandler>
  extendLifecycle?: Partial<FormLifecycle>
  extendState?: (state: FormState) => void
}
```

Init engine:

``` ts
createFormEngine({
  schema,
  plugins: [HydrationPlugin]
})
```

------------------------------------------------------------------------

## 5.2 Tại sao cần plugin?

Không thể dùng full pipeline cho form nhỏ.

  Form Type          Plugin
  ------------------ -------------------------
  Feedback nhỏ       Không plugin
  CRUD vừa           HydrationPlugin
  Dynamic form lớn   \+ Relation + AsyncMeta

Giữ core nhẹ, mở rộng khi cần.

------------------------------------------------------------------------

# 6. Hydration Plugin

Giải quyết update mode.

Public API:

``` ts
api.hydrate(data)
```

Flow:

1.  Replace values atomic
2.  Reset errors
3.  Reset touched
4.  Recompute dirty
5.  validateAll()
6.  Update isValid
7.  notify once

Hydration phải chạy atomic (batch update).

------------------------------------------------------------------------

# 7. Touched & Dirty Tracking

## 7.1 touched

Set khi:

-   onBlur
-   hoặc change lần đầu

Không set khi hydrate.

``` ts
touched[field] = true
```

------------------------------------------------------------------------

## 7.2 dirty

``` ts
dirty[field] = values[field] !== initialValues[field]
```

Hydrate phải:

-   update initialValues nếu là edit mode
-   hoặc giữ nguyên nếu chỉ replace tạm

------------------------------------------------------------------------

# 8. clearAll vs reset

## 8.1 clearAll()

Clear toàn bộ state:

``` ts
api.clearAll()
```

Flow:

-   values = {}
-   errors = {}
-   touched = {}
-   dirty = {}
-   isValid = true
-   notify once

------------------------------------------------------------------------

## 8.2 reset()

Reset về initialValues:

``` ts
api.reset()
```

Không xoá initialValues.

------------------------------------------------------------------------

# 9. State Ownership Strategy

Core nên giữ:

``` ts
const stateRef = useRef<FormState>()
```

Command đọc từ stateRef để tránh stale closure.

React chỉ subscribe render.

Không cho phép mutate state trực tiếp ngoài engine.

------------------------------------------------------------------------

# 10. Execution Modes

## 10.1 Minimal Mode (default)

Không plugin:

-   change
-   validate
-   submit
-   reset

Không pipeline.

------------------------------------------------------------------------

## 10.2 Advanced Mode (plugin)

Có:

-   Command pipeline
-   Relation chain
-   Async barrier
-   Dependency graph

Chỉ inject khi cần.

------------------------------------------------------------------------

# 11. Lifecycle

INIT ↓ READY ↓ HYDRATING ↓ READY ↓ SUBMITTING ↓ READY

Không nên chỉ có một trạng thái READY.

------------------------------------------------------------------------

# 12. Public API chuẩn

``` ts
api.change(field, value)
api.validate(field)
api.validateAll()
api.submit()
api.hydrate(data)
api.reset()
api.clearAll()
api.getState()
```

Không expose setData trực tiếp.

------------------------------------------------------------------------

# 13. Render Error Strategy

Pseudo:

if (schemaFatalError) render SchemaErrorSummary

if (fieldSchemaError) render FieldErrorPlaceholder

else render NormalField

Không crash vì registry thiếu.

------------------------------------------------------------------------

# 14. Test Checklist

## Structural

-   Duplicate key
-   Layout reference missing
-   Circular relation
-   Invalid layout node

## Interaction

-   Change → touched true
-   Change → dirty true
-   Reset → dirty false
-   Hydrate → dirty false

## Sync

-   clearAll → UI empty
-   reset → UI initial
-   hydrate → UI updated

## Edge

-   Unknown component
-   Unknown validator
-   Field missing in layout
-   Field in layout missing in fields

------------------------------------------------------------------------

# 15. State Accessor Pattern

## 15.1 Vấn đề

Core hiện tại nhận `RefObject<T>` từ React:

``` ts
import type { RefObject } from 'react'

function createFormEngineAPI(
  dataRef: RefObject<Record<string, any>>,
  ...
)
```

Điều này buộc core phụ thuộc React.

------------------------------------------------------------------------

## 15.2 Giải pháp: StateAccessor

Thay RefObject bằng interface thuần:

``` ts
interface StateAccessor {
  getData: () => Record<string, any>
  getErrors: () => Record<string, string[]>
  getSchema: () => FormSchema
}
```

Core chỉ gọi `accessor.getData()` — không biết data đến từ `useRef`,
`reactive()`, hay plain object.

React adapter tự wrap `useRef` thành `StateAccessor`:

``` ts
// React adapter
const accessor: StateAccessor = {
  getData: () => dataRef.current,
  getErrors: () => errorsRef.current,
  getSchema: () => schemaRef.current,
}
```

------------------------------------------------------------------------

# 16. Package Separation

## 16.1 Tại sao phải tách package?

Nếu core nằm chung folder với React adapter → developer vẫn có thể
import React code vào core → coupling quay lại.

Tách thành 2 package riêng biệt đảm bảo boundary rõ ràng.

------------------------------------------------------------------------

## 16.2 Cấu trúc packages

``` text
src/
├── form-core/                ← Package riêng, 0% React/framework
│   ├── FormEngineCore.ts     ← Main engine class
│   ├── state.ts              ← FormState model + management
│   ├── api.ts                ← Core API (dùng StateAccessor)
│   ├── utils.ts              ← Pure utility functions
│   ├── schema-validator.ts   ← Structural + Recoverable validation
│   ├── lifecycle.ts          ← Lifecycle state machine
│   ├── plugin.ts             ← Plugin system
│   ├── types/                ← Pure TypeScript types
│   │   ├── schema.ts
│   │   ├── events.ts
│   │   ├── commands.ts
│   │   ├── state.ts
│   │   └── api.ts
│   ├── registry/             ← Event + Command registries (pure)
│   ├── builtins/             ← Validators, transforms, commands
│   └── index.ts
│
├── form-engine/              ← React adapter only
│   ├── useFormEngine.ts      ← React hook → create FormEngineCore
│   ├── FormEngineRenderer.tsx
│   ├── types.ts              ← FieldProps, FieldComponent (React types)
│   ├── registry/             ← Component registry (React.ComponentType)
│   ├── fields/               ← Built-in React field components
│   └── index.ts
```

------------------------------------------------------------------------

## 16.3 Dependency Direction

``` text
form-engine (React) ──depends on──▶ form-core (Pure TS)
form-core ──depends on──▶ NOTHING (no framework)
```

Rule: `form-core/` KHÔNG BAO GIỜ import từ `form-engine/` hoặc `react`.

------------------------------------------------------------------------

## 16.4 Cái gì thuộc form-core, cái gì thuộc form-engine?

  Thuộc form-core             Thuộc form-engine (React)
  --------------------------- --------------------------------
  FormState model             useFormEngine hook
  Event pipeline              FormEngineRenderer component
  Command execution           Built-in field components (JSX)
  Schema validation           Component registry (React types)
  Plugin system               FieldProps, FieldComponent types
  Lifecycle management        CSS styles
  Dirty/touched tracking      React-specific error rendering
  Registry (event, command)
  Built-in validators
  Built-in transforms
  Built-in commands
  Utility functions

------------------------------------------------------------------------

# 17. Subscription Model

## 17.1 Core expose subscribe

``` ts
class FormEngineCore {
  private subscribers: Set<(state: FormState) => void> = new Set()

  subscribe(listener: (state: FormState) => void): () => void {
    this.subscribers.add(listener)
    return () => this.subscribers.delete(listener)
  }

  private notify(): void {
    const snapshot = this.getState()
    this.subscribers.forEach(fn => fn(snapshot))
  }
}
```

Mỗi khi state thay đổi (change, validate, hydrate, reset...), core gọi
`notify()`.

------------------------------------------------------------------------

## 17.2 React adapter dùng useSyncExternalStore

``` ts
import { useSyncExternalStore } from 'react'

function useFormEngine(schema, options?) {
  const engine = useRef(new FormEngineCore({ schema, ...options }))

  const state = useSyncExternalStore(
    (cb) => engine.current.subscribe(cb),
    () => engine.current.getState()
  )

  return { state, api: engine.current }
}
```

Adapter khác (Vue, Svelte, vanilla JS) dùng cơ chế subscribe tương tự.

------------------------------------------------------------------------

# 18. Plugin Install Flow

## 18.1 Plugin Interface chi tiết

``` ts
interface FormPlugin {
  name: string
  install(engine: FormEngineCore): void
}
```

`install()` nhận engine instance, có thể:

-   Đăng ký thêm commands
-   Hook vào lifecycle
-   Extend state
-   Subscribe để side effects

------------------------------------------------------------------------

## 18.2 Install Order

``` ts
const engine = new FormEngineCore({
  schema,
  plugins: [DirtyTrackingPlugin, HydrationPlugin, DevToolsPlugin]
})
```

Flow:

1.  Init core state từ schema defaults
2.  Run schema validation (structural)
3.  Install plugins theo thứ tự
4.  Mỗi plugin gọi `install(engine)` → đăng ký hooks / commands
5.  Emit lifecycle `onReady`

Plugin install phải idempotent — gọi 2 lần không gây side effects.

------------------------------------------------------------------------

## 18.3 Built-in Plugins (dự kiến)

  Plugin                 Chức năng
  ---------------------- ------------------------------------------------
  DirtyTrackingPlugin    Track dirty/touched state cho từng field
  HydrationPlugin        Atomic hydrate flow (replace → reset → validate)
  DevToolsPlugin         Log state changes, timeline, debug info
  EnterNavigationPlugin  Enter key → focus next field
  RelationPlugin         Field dependency graph

------------------------------------------------------------------------

# 19. Schema Validation Flow

## 19.1 Khi nào validate?

Schema validation chạy tại thời điểm `new FormEngineCore({ schema })`.

KHÔNG chạy lại khi data thay đổi — chỉ validate schema structure 1 lần.

------------------------------------------------------------------------

## 19.2 Structural Validation (Fatal)

Kiểm tra:

-   Duplicate field path trong tất cả rows
-   Layout reference đến field không tồn tại
-   Circular relation (nếu có RelationPlugin)
-   Invalid schema structure (missing `rows`, wrong types)

``` ts
interface SchemaValidationResult {
  fatal: boolean
  structuralErrors: string[]
  recoverableWarnings: string[]
}
```

Nếu `fatal = true` → throw error, KHÔNG mount form.

------------------------------------------------------------------------

## 19.3 Recoverable Validation (Soft)

Không crash, chỉ degrade:

-   Component type chưa registered → render fallback placeholder
-   Validator key chưa registered → skip + warn
-   Event key chưa registered → skip + warn

``` ts
// Fallback rendering
if (!hasComponent(field.type)) {
  render: `⚠ Field "${field.path}" — Component "${field.type}" not registered`
}
```

------------------------------------------------------------------------

## 19.4 AJV Integration (optional)

Có thể dùng AJV cho structural validation:

``` ts
import Ajv from 'ajv'

const ajv = new Ajv()
const validate = ajv.compile(formSchemaJsonSchema)

if (!validate(schema)) {
  return { fatal: true, structuralErrors: validate.errors }
}
```

AJV là optional dependency — nếu không cài, fallback sang manual checks.

------------------------------------------------------------------------

# 20. Event Trigger Filtering

## 20.1 Trigger Types

Mỗi event có `trigger` field:

``` ts
type EventTrigger = 'change' | 'blur' | 'submit' | 'always'
```

-   `change` → chạy khi value thay đổi
-   `blur` → chạy khi field mất focus
-   `submit` → chạy khi validateAll / submit
-   `always` → chạy ở mọi trigger
-   Không set trigger → mặc định là `change`

------------------------------------------------------------------------

## 20.2 Filtering Logic (thuộc Core)

Logic filter events phải nằm trong core, KHÔNG trong React renderer:

``` ts
// form-core/api.ts
function getEventsForTrigger(
  events: EventDefinition[], 
  trigger: EventTrigger
): EventDefinition[] {
  return events.filter(e => 
    !e.trigger || 
    e.trigger === trigger || 
    e.trigger === 'always'
  )
}
```

React renderer chỉ gọi:

``` ts
// onChange → api.handleChange(field, value)
// onBlur  → api.handleBlur(field)
```

Core tự filter events phù hợp.

------------------------------------------------------------------------

## 20.3 Submit Trigger

Khi submit, chạy tất cả events có trigger `submit` hoặc `always`.

Đặc biệt: submit-triggered validation errors phải bị clear khi user
bắt đầu typing lại (change event). Logic này thuộc core.

------------------------------------------------------------------------

# 21. Core/Adapter Boundary

## 21.1 Boundary Diagram

``` text
┌─────────────────────────────────────────────────┐
│                  form-core                       │
│                                                  │
│  ┌──────────┐  ┌───────────┐  ┌──────────────┐  │
│  │ State    │  │ Event     │  │ Command      │  │
│  │ Manager  │  │ Pipeline  │  │ Executor     │  │
│  └────┬─────┘  └─────┬─────┘  └──────┬───────┘  │
│       │              │               │           │
│  ┌────┴──────────────┴───────────────┴────────┐  │
│  │         FormEngineCore                     │  │
│  │  - change(field, value)                    │  │
│  │  - validate(field)                         │  │
│  │  - validateAll()                           │  │
│  │  - submit(onSuccess, onError)              │  │
│  │  - hydrate(data)                           │  │
│  │  - reset()                                 │  │
│  │  - clearAll()                              │  │
│  │  - getState() → FormState                  │  │
│  │  - subscribe(listener) → unsubscribe       │  │
│  └────────────────────┬───────────────────────┘  │
│                       │                          │
│          subscribe / getState                    │
└───────────────────────┼──────────────────────────┘
                        │
           ┌────────────┴────────────┐
           │                         │
    ┌──────┴──────┐          ┌───────┴───────┐
    │ form-engine │          │  Vue adapter  │
    │  (React)    │          │  (future)     │
    │             │          │               │
    │ useForm     │          │ useForm       │
    │ Engine()    │          │ Engine()      │
    │ Renderer    │          │ Renderer      │
    └─────────────┘          └───────────────┘
```

------------------------------------------------------------------------

## 21.2 Communication Protocol

React adapter → Core:

-   `engine.change(field, value)` — khi user gõ
-   `engine.handleBlur(field)` — khi field blur
-   `engine.submit(...)` — khi user submit

Core → React adapter:

-   `subscribe(listener)` — core notify mỗi khi state thay đổi
-   Adapter nhận `FormState` snapshot, trigger re-render

------------------------------------------------------------------------

## 21.3 Những gì KHÔNG được cross boundary

  Core KHÔNG được                 Adapter KHÔNG được
  ------------------------------- ----------------------------------
  Import React                    Filter events theo trigger
  Biết về DOM                     Tự validate schema
  Render JSX                      Quản lý FormState
  Gọi setState / useRef           Tự chạy command pipeline
  Biết về FieldComponent type     Mutate core state trực tiếp

------------------------------------------------------------------------

# 22. Kết luận

Version mới nên đạt:

-   Core tối giản, tách thành package riêng (`form-core`)
-   0% framework dependency trong core
-   Plugin mở rộng capability
-   Schema validation 2 cấp
-   Hydration lifecycle rõ ràng
-   Dirty/touched tracking chuẩn
-   clearAll/reset tách biệt
-   Atomic update
-   Subscription model cho mọi framework
-   Event trigger filtering thuộc core

Engine nhỏ nhưng đủ mạnh để scale khi cần.
Adapter pattern cho phép dùng với React, Vue, Svelte, hoặc vanilla JS.
