# Plugin System — Technical Document

## Plugin Lifecycle

```mermaid
sequenceDiagram
    participant App
    participant Hook as useFormEngine
    participant Core as form-core API
    participant Plugin as Plugin Instance

    App->>Plugin: createPlugin(schema)
    App->>Hook: useFormEngine(data, errors, schema, setData, setErrors, { plugins: [plugin] })
    Hook->>Core: createFormEngineAPI(accessor, setData, setErrors)
    Hook->>Plugin: plugin.install(api, accessor, setData, setErrors)
    Plugin->>Core: api.on("form:hydrate", handler)
    Plugin->>Core: api.on("form:reset", handler)
    Plugin->>Core: api.on("form:clear", handler)
    Note over Plugin: Plugin is now active
```

## Plugin Interface

```typescript
interface FormEnginePlugin {
  /** Unique plugin name */
  name: string;
  
  /** Called when plugin is installed into a form instance */
  install: (
    api: FormEngineAPI,
    accessor: StateAccessor,
    setData: SetDataFn,
    setErrors: SetErrorsFn,
  ) => void;
}
```

### Install Parameters

| Parameter | Type | Purpose |
|-----------|------|---------|
| `api` | `FormEngineAPI` | Read/write values, execute events/commands, emit/listen events |
| `accessor` | `StateAccessor` | Read current state (`getData()`, `getErrors()`, `getSchema()`) |
| `setData` | `SetDataFn` | Replace form data |
| `setErrors` | `SetErrorsFn` | Replace form errors |

## Plugin Coordination

Plugins coordinate through the event system. The hydration plugin emits events that other plugins listen to:

```mermaid
graph LR
    H["Hydration Plugin"]
    D["Dirty Tracking"]
    FD["Field Dependencies"]

    H -->|"form:hydrate"| D
    H -->|"form:hydrate"| FD
    H -->|"form:reset"| D
    H -->|"form:reset"| FD
    H -->|"form:clear"| D
    H -->|"form:clear"| FD

    style H fill:#2d6a4f,color:#fff
    style D fill:#1d3557,color:#fff
    style FD fill:#6a040f,color:#fff
```

## Event Flow — User Change vs Hydration

```mermaid
flowchart TD
    A{Source?}
    A -->|User types| B[onChange callback]
    A -->|API load| C[hydration.hydrate]

    B --> D[executeEvents pipeline]
    D --> E[setData + setErrors]
    E --> F[dirty.trackChange]
    E --> G[deps.handleChange]
    G -->|clearOnChange| H[Clear dependent fields]

    C --> I[Replace data atomically]
    I --> J[emit 'form:hydrate']
    J --> K[dirty: reset baseline]
    J --> L[deps: resolve only, NO clear]

    style B fill:#2d6a4f,color:#fff
    style C fill:#1d3557,color:#fff
```

## Built-in Plugins

### Hydration Plugin

**Purpose:** Manage data loading for edit/update mode.

```mermaid
stateDiagram-v2
    [*] --> Empty: createHydrationPlugin()
    Empty --> Installed: install()
    Installed --> Hydrated: hydrate(data)
    Hydrated --> Installed: reset()
    Hydrated --> Empty: clearAll()
    Installed --> Empty: clearAll()
```

**Key behaviors:**
- `hydrate()` is atomic: replace data → reset errors → reset touched → snapshot → emit
- `reset()` restores to last hydrated values
- `clearAll()` sets everything to `{}`

### Dirty Tracking Plugin

**Purpose:** Track which fields have changed from initial values.

**Algorithm:**
```
trackChange(path, newValue):
  initialValue = getValueByPath(snapshot, path)
  dirtyMap[path] = !isEqual(newValue, initialValue)
```

**Event responses:**
| Event | Action |
|-------|--------|
| `form:hydrate` | `snapshot = deepClone(newData)`, `dirtyMap = {}` |
| `form:reset` | `snapshot = deepClone(restoredData)`, `dirtyMap = {}` |
| `form:clear` | `snapshot = {}`, `dirtyMap = {}` |

### Conditional Fields Plugin

**Purpose:** Compute field visibility/disabled/required from schema conditions.

**Evaluation flow:**
```mermaid
flowchart LR
    Schema["FieldSchema.conditions"] --> Eval["evaluateConditions()"]
    Data["Form Data"] --> Eval
    Eval --> State["FieldState"]
    State --> Hidden["hidden: boolean"]
    State --> Disabled["disabled: boolean"]
    State --> Required["required: boolean"]
```

### Field Dependencies Plugin

**Purpose:** Handle field-to-field dependency chains.

**Internal indexes:**
```
fieldIndex:  { path → FieldSchema }     // Flat field lookup
sourceIndex: { sourcePath → [depPaths] } // Reverse dependency map
```

**handleChange flow:**
```mermaid
flowchart TD
    A[handleChange sourcePath, value] --> B{Has dependents?}
    B -->|No| C[Return empty]
    B -->|Yes| D[For each dependent]
    D --> E{clearOnChange?}
    E -->|Yes| F[Clear dependent value]
    D --> G{setValue mapping?}
    G -->|Yes| H[Auto-set from mapping]
    D --> I{Async source?}
    I -->|Yes| J[Fetch new options]
    F --> K[Apply data updates]
    H --> K
    K --> L[Clear errors for modified]
    L --> M[Return modified paths]
```

## Creating a Custom Plugin

```typescript
import type { FormEnginePlugin } from "./form-plugins";

export const createMyPlugin = (): FormEnginePlugin & {
  // Add custom public methods here
  getStats: () => { changeCount: number };
} => {
  let changeCount = 0;

  return {
    name: "my-plugin",

    install: (api, accessor, setData, setErrors) => {
      // Subscribe to events
      api.on("form:hydrate", () => {
        changeCount = 0;
      });
    },

    getStats: () => ({ changeCount }),
  };
};
```
