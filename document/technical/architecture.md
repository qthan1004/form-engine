# Architecture Overview

## System Architecture

```mermaid
graph TB
    subgraph "form-core (0% Framework)"
        Types["types/<br/>schema, events, commands, api, state"]
        Registry["registry/<br/>events, commands"]
        Builtins["builtins/<br/>validation, transforms, commands"]
        API["api.ts<br/>createFormEngineAPI()"]
        Validation["validation/<br/>validateFormSchema()"]
    end

    subgraph "utils (Pure Functions)"
        Utils["deepClone, getValueByPath,<br/>setValueByPath, isEmpty, isEqual"]
    end

    subgraph "form-plugins (Framework-agnostic)"
        Hydration["hydration/"]
        DirtyTracking["dirty-tracking/"]
        ConditionalFields["conditional-fields/"]
        FieldDependencies["field-dependencies/"]
    end

    subgraph "form-engine (React Adapter)"
        Hook["useFormEngine()"]
        Renderer["FormEngineRenderer"]
        Fields["Built-in Fields<br/>Input, Select, Checkbox, ..."]
        CompRegistry["Component Registry"]
    end

    API --> Types
    API --> Registry
    API --> Utils
    Builtins --> Registry
    Validation --> Types

    Hydration --> API
    DirtyTracking --> API
    ConditionalFields --> API
    FieldDependencies --> API
    Hydration --> Utils
    DirtyTracking --> Utils

    Hook --> API
    Renderer --> CompRegistry
    Renderer --> Fields
    Hook -.->|"installs"| Hydration
    Hook -.->|"installs"| DirtyTracking
    Hook -.->|"installs"| ConditionalFields
    Hook -.->|"installs"| FieldDependencies
```

## Dependency Direction

```mermaid
graph LR
    FE["form-engine<br/>(React)"] -->|depends on| FC["form-core<br/>(Pure TS)"]
    FP["form-plugins"] -->|depends on| FC
    FE -->|depends on| FP
    FC -->|depends on| U["utils"]
    FP -->|depends on| U

    style FC fill:#2d6a4f,color:#fff
    style FE fill:#1d3557,color:#fff
    style FP fill:#6a040f,color:#fff
    style U fill:#495057,color:#fff
```

> **Rule:** `form-core` NEVER imports from `form-engine`, `form-plugins`, or `react`.

## Layer Responsibilities

| Layer | Responsibility | Framework? |
|-------|---------------|:---:|
| **utils** | Pure helper functions | ❌ |
| **form-core** | State management, event pipeline, validation, commands | ❌ |
| **form-plugins** | Hydration, dirty tracking, conditional fields, dependencies | ❌ |
| **form-engine** | React hook, renderer, field components, component registry | ✅ React |

## Data Flow

```mermaid
sequenceDiagram
    participant User
    participant Renderer as FormEngineRenderer
    participant Hook as useFormEngine
    participant Core as form-core API
    participant Plugins as Plugins

    User->>Renderer: Types in field
    Renderer->>Hook: onChange(path, value)
    Hook->>Core: executeEvents([trim, validate], path, value)
    Core->>Core: Run event pipeline
    Core-->>Hook: transformed value + errors
    Hook->>Plugins: dirty.trackChange(path, value)
    Hook->>Plugins: deps.handleChange(path, value)
    Hook-->>Renderer: setData(newData), setErrors(newErrors)
    Renderer-->>User: Re-render with new state
```

## Module Detail

### form-core

```
form-core/
├── types/
│   ├── schema.ts       ← FormSchema, FieldSchema, RowSchema, ConditionRule
│   ├── events.ts       ← EventContext, EventHandler, EventDefinition
│   ├── commands.ts     ← CommandContext, CommandHandler, CommandDefinition
│   ├── api.ts          ← FormEngineAPI, StateAccessor
│   └── state.ts        ← FormState
├── registry/
│   ├── events.ts       ← registerEvent(), getEvent(), hasEvent()
│   └── commands.ts     ← registerCommand(), getCommand(), hasCommand()
├── builtins/
│   ├── constants/      ← VALIDATION_MESSAGES, VALIDATION_PATTERNS
│   ├── validation/     ← 9 validators
│   ├── transforms/     ← 6 transforms
│   └── commands/       ← 9 commands
├── validation/
│   └── validateFormSchema.ts
├── utils/
│   └── flattenSchema.ts
├── api.ts              ← createFormEngineAPI()
└── index.ts
```

### form-engine

```
form-engine/
├── hooks/
│   └── useFormEngine.ts   ← Creates StateAccessor from React refs
├── helpers/
│   └── initializeFormEngine.ts
├── components/
│   ├── FormEngineRenderer.tsx
│   └── fields/            ← 7 built-in components + FieldErrors
├── registry/
│   └── components.ts      ← registerComponent(), getComponent()
├── types/
│   └── components.ts      ← FieldProps, FormEngineProps
├── plugins/
│   └── index.ts           ← Re-export from form-plugins
├── examples/              ← 7 example files
└── index.ts
```

### form-plugins

```
form-plugins/
├── types.ts               ← FormEnginePlugin, SetDataFn, SetErrorsFn
├── hydration/index.ts     ← createHydrationPlugin()
├── dirty-tracking/index.ts ← createDirtyTracking()
├── conditional-fields/index.ts ← createConditionalFields()
├── field-dependencies/index.ts ← createFieldDependencies()
├── __tests__/             ← 5 test files
└── index.ts
```
