# Event & Command Pipeline — Technical Document

## Event System

### Overview

Events are field-level operations that run in a sequential pipeline. They handle transformations (trim, lowercase) and validations (validateRequired, validateEmail).

### Event Pipeline Flow

```mermaid
sequenceDiagram
    participant Renderer
    participant API as form-core API
    participant Registry as Event Registry
    participant E1 as Event 1 (trim)
    participant E2 as Event 2 (lowercase)
    participant E3 as Event 3 (validateEmail)

    Renderer->>API: executeEvents([trim, lowercase, validateEmail], "email", "  HELLO@X.COM  ")
    API->>Registry: getEvent("trim")
    Registry-->>API: trimHandler
    API->>E1: trimHandler(context, args)
    E1-->>API: "HELLO@X.COM"

    API->>Registry: getEvent("lowercase")
    Registry-->>API: lowercaseHandler
    API->>E2: lowercaseHandler(context, args)
    E2-->>API: "hello@x.com"

    API->>Registry: getEvent("validateEmail")
    Registry-->>API: validateEmailHandler
    API->>E3: validateEmailHandler(context, args)
    E3-->>API: "hello@x.com" (+ set errors if invalid)

    API-->>Renderer: "hello@x.com"
```

### EventContext

```typescript
interface EventContext {
  value: any;                                    // Current field value (mutated through pipeline)
  data: Record<string, any>;                     // Full form data snapshot
  errors: Record<string, string[]>;              // Full form errors snapshot
  path: string;                                  // Current field path
  setValue: (path: string, value: any) => void;  // Set any field value
  setError: (path: string, errors: string[]) => void; // Set any field errors
  getValue: (path: string) => any;               // Read any field value
  getError: (path: string) => string[];          // Read any field errors
  executeCommand: (key: string, payload?: any) => Promise<any>;
}
```

### Event Handler Signature

```typescript
type EventHandler = (context: EventContext, args?: any) => any | Promise<any>;
```

**Rules:**
- Return value becomes `context.value` for next event in pipeline
- If handler returns `undefined`, value is preserved
- Async handlers are awaited before next event runs
- `setError()` is cumulative — each validator adds/removes its own message

### Event Pipeline Algorithm

```mermaid
flowchart TD
    Start["executeEvents(events, path, value)"] --> Init["currentValue = value"]
    Init --> Loop{"More events?"}
    Loop -->|Yes| Get["handler = registry.get(event.key)"]
    Get --> Check{Handler exists?}
    Check -->|No| Warn["console.warn + skip"]
    Check -->|Yes| Exec["result = handler(context, event.args)"]
    Exec --> Update["currentValue = result ?? currentValue"]
    Update --> Loop
    Warn --> Loop
    Loop -->|No| Return["return currentValue"]
```

### Event Registration

```typescript
import { registerEvent, getEvent, hasEvent } from "./form-core";

// Register
registerEvent("myValidator", (context, args) => {
  // validation logic
  return context.value;
});

// Check
hasEvent("myValidator"); // true

// Retrieve
const handler = getEvent("myValidator");
```

---

## Command System

### Overview

Commands are global form actions that operate on the entire form state. They have access to all data, errors, and schema.

### Command Execution Flow

```mermaid
sequenceDiagram
    participant Component
    participant API as form-core API
    participant Registry as Command Registry
    participant Command as Command Handler
    participant State as Form State

    Component->>API: executeCommand("validateAll")
    API->>Registry: getCommand("validateAll")
    Registry-->>API: validateAllHandler
    API->>API: Build CommandContext
    API->>Command: validateAllHandler(context, payload)
    Command->>State: Read schema.rows → iterate fields
    Command->>State: For each field: executeEvents(field.events)
    Command-->>API: Return result
    API-->>Component: Command complete
```

### CommandContext

```typescript
interface CommandContext {
  data: Record<string, any>;           // Current form data
  errors: Record<string, string[]>;    // Current form errors
  schema: FormSchema;                  // Form schema
  setValue: (path: string, value: any) => void;
  setError: (path: string, errors: string[]) => void;
  getValue: (path: string) => any;
  getError: (path: string) => string[];
  setData: (data: Record<string, any>) => void;        // Replace all data
  setErrors: (errors: Record<string, string[]>) => void; // Replace all errors
  executeEvents: (events, path, value) => Promise<any>;   // Run event pipeline
}
```

### Built-in Command Details

```mermaid
graph TB
    subgraph "Data Commands"
        clearForm["clearForm<br/>data = {}, errors = {}"]
        resetErrors["resetErrors<br/>errors = {}"]
        resetForm["resetForm<br/>data = initialData, errors = {}"]
        loadData["loadData<br/>data = payload"]
        mergeData["mergeData<br/>data = {...data, ...payload}"]
        setValue["setValue<br/>data[path] = value"]
        setError["setError<br/>errors[path] = messages"]
    end

    subgraph "Action Commands"
        validateAll["validateAll<br/>iterate all fields → run validation events"]
        submit["submit<br/>validateAll → if valid → onSuccess()"]
    end

    submit -->|calls| validateAll
```

### validateAll Flow

```mermaid
flowchart TD
    Start["executeCommand('validateAll')"] --> Reset["Clear all existing errors"]
    Reset --> Iterate["For each row in schema.rows"]
    Iterate --> Field["For each field in row.fields"]
    Field --> Events{"Has events?"}
    Events -->|No| Field
    Events -->|Yes| Run["executeEvents(field.events, field.path, currentValue)"]
    Run --> Field
    Field --> Done["Errors accumulated via setError()"]
```

### submit Flow

```mermaid
flowchart TD
    Start["executeCommand('submit', { onSuccess, onError })"]
    Start --> Validate["executeCommand('validateAll')"]
    Validate --> Check{"Any errors?"}
    Check -->|No| Success["onSuccess(data)"]
    Check -->|Yes| Error["onError(errors)"]
```

---

## Registry Pattern

Both events and commands use the same registry pattern:

```mermaid
classDiagram
    class Registry~T~ {
        -handlers: Map&lt;string, T&gt;
        +register(key: string, handler: T): void
        +get(key: string): T | undefined
        +has(key: string): boolean
        +getAll(): Map&lt;string, T&gt;
    }

    class EventRegistry {
        +registerEvent(key, handler)
        +getEvent(key)
        +hasEvent(key)
    }

    class CommandRegistry {
        +registerCommand(key, handler)
        +getCommand(key)
        +hasCommand(key)
    }

    Registry <|-- EventRegistry : implements
    Registry <|-- CommandRegistry : implements
```

### Registration Timing

```mermaid
flowchart LR
    A["App Start"] --> B["initializeFormCore()"]
    B --> C["Register built-in validators"]
    B --> D["Register built-in transforms"]
    B --> E["Register built-in commands"]
    C & D & E --> F["initializeFormEngine()"]
    F --> G["Register React components"]
    G --> H["App Ready"]
```
