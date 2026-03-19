# form-plugins — Guide

> Standalone plugin library for form-engine. Depends only on form-core + utils.

## Overview

`form-plugins` contains per-instance plugins that extend form behavior. Each plugin is created via a factory function and installed into a form instance. Plugins are **framework-agnostic** — they work with any adapter (React, Vue, etc.).

## Architecture

```
form-plugins/
├── types.ts                    ← FormEnginePlugin interface, SetDataFn, SetErrorsFn
├── hydration/index.ts          ← Hydration plugin (data loading, reset, dirty, touched)
├── dirty-tracking/index.ts     ← Standalone dirty tracking plugin
├── conditional-fields/index.ts ← Conditional visibility/disabled/required
├── field-dependencies/index.ts ← Field-to-field dependency chains
├── __tests__/                  ← Unit tests for all plugins
└── index.ts                    ← Barrel export
```

## Plugin Interface

All plugins implement `FormEnginePlugin`:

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

Manages data loading (edit/update mode), dirty tracking, touched tracking, reset, and clear operations.

### Usage

```typescript
import { createHydrationPlugin } from "./form-plugins";

const hydration = createHydrationPlugin();

// After install (done by useFormEngine):
hydration.hydrate(apiData);         // Load external data
hydration.isDirty("email");         // Check field dirty
hydration.getDirtyFields();         // ["email", "name"]
hydration.isTouched("email");       // Check field touched
hydration.markTouched("email");     // Mark as touched
hydration.reset();                  // Reset to initial values
hydration.clearAll();               // Clear everything
```

### API

| Method | Description |
|--------|-------------|
| `hydrate(data)` | Atomic data load: replace values → reset errors → reset touched → snapshot |
| `reset()` | Restore to initial values, clear errors/touched/dirty |
| `clearAll()` | Clear all state |
| `setInitialValues(data)` | Set baseline for dirty comparison |
| `getInitialValues()` | Get initial values snapshot |
| `isDirty(path?)` | Check dirty state (field or entire form) |
| `getDirtyFields()` | Get list of dirty field paths |
| `isTouched(path?)` | Check touched state |
| `markTouched(path)` | Mark field as touched |
| `getTouchedFields()` | Get list of touched field paths |

### Events Emitted

| Event | When | Data |
|-------|------|------|
| `form:hydrate` | After hydrate() | `newData` |
| `form:reset` | After reset() | `initialValues` |
| `form:clear` | After clearAll() | — |

---

## Dirty Tracking Plugin

Standalone dirty tracking (lighter than hydration if you don't need full lifecycle).

### Usage

```typescript
import { createDirtyTracking } from "./form-plugins";

const dirty = createDirtyTracking();

// After install:
dirty.trackChange("email", "new@email.com");
dirty.isDirty("email");       // true
dirty.isDirtyForm();           // true
dirty.getDirtyFields();        // ["email"]
dirty.getDirtyMap();           // { email: true, name: false }
dirty.resetSnapshot();         // Current data becomes new baseline
dirty.clear();                 // Clear all tracking
```

### Events Listened

| Event | Behavior |
|-------|----------|
| `form:hydrate` | Reset baseline with hydrated data |
| `form:reset` | Reset baseline with restored data |
| `form:clear` | Clear snapshot and dirty map |

---

## Conditional Fields Plugin

Evaluates `conditions` defined in FieldSchema to compute visibility, disabled, and required states.

### Schema Configuration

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

### Supported Operators

| Operator | Description | Example |
|----------|-------------|---------|
| `eq` | Equal | `{ field: "type", eq: "admin" }` |
| `neq` | Not equal | `{ field: "type", neq: "guest" }` |
| `in` | Value in array | `{ field: "role", in: ["admin", "editor"] }` |
| `notIn` | Value not in array | `{ field: "role", notIn: ["guest"] }` |
| `empty` | Value is empty | `{ field: "name", empty: true }` |
| `notEmpty` | Value is not empty | `{ field: "name", notEmpty: true }` |

### Usage

```typescript
import { createConditionalFields } from "./form-plugins";

const conditional = createConditionalFields(schema);

// Check individual fields:
conditional.isHidden("companyName", formData);   // true/false
conditional.isDisabled("companyName", formData);  // true/false
conditional.isRequired("companyName", formData);  // true/false

// Evaluate all at once:
const stateMap = conditional.evaluate(formData);
// { companyName: { hidden: false, disabled: true, required: true } }
```

---

## Field Dependencies Plugin

Handles declarative field-to-field dependencies: filtering options, clearing values, auto-setting values.

### Schema Configuration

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
        emptyPlaceholder: "Select a country first",
      },
    }],
  }],
};
```

### Features

| Feature | Description |
|---------|-------------|
| `filterOptions.mapping` | Filter options based on source field value |
| `filterOptions.source` | Async callback to load options |
| `clearOnChange` | Clear dependent value when source changes (user interaction only) |
| `setValue` | Auto-set value from mapping |
| `disableWhenEmpty` | Disable when source is empty |
| `emptyPlaceholder` | Show placeholder when source is empty |

### Plugin Coordination

The plugin distinguishes between **user changes** and **hydration**:

| Source | clearOnChange | Dirty? |
|--------|:---:|:---:|
| User changes source field | ✅ Clear | ✅ Mark dirty |
| `hydration.hydrate(data)` | ❌ No clear | ❌ Not dirty |
| `hydration.reset()` | ❌ No clear | ❌ Reset dirty |

### Usage

```typescript
import { createFieldDependencies } from "./form-plugins";

const deps = createFieldDependencies(schema);

// On user change:
const modified = deps.handleChange("country", "us", formData);
// → ["city"] (paths that were modified)

// On render:
const overrides = deps.resolve("city", formData);
// → { options: [...filtered], disabled: false }

// Check dependencies:
deps.hasDependents("country"); // true
deps.getDependents("country"); // ["city"]
```
