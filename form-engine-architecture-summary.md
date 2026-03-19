# Form Engine Architecture Notes (Discussion Summary)

## 1. Schema Validation Strategy

### Structural Validation (AJV)

Use AJV to validate JSON structure: - Required root keys (registry,
layout, rules) - Correct data types - Enum validation for field types -
Required properties inside definitions

Structural errors → Do NOT mount form.

------------------------------------------------------------------------

### Semantic Validation (Custom)

Handled manually after AJV:

-   Layout field key must exist in registry
-   Rule references must exist
-   No duplicate section IDs
-   No circular rule dependencies

Semantic errors: - Strict mode → throw error - Soft mode → warning +
ignore invalid item

Rule errors must NEVER fail silently.

------------------------------------------------------------------------

## 2. Schema Layer Separation

Schema should be logically separated into:

-   meta
-   registry (field definitions)
-   layout (render tree)
-   rules (behavior layer)

### Registry Example

``` json
{
  "registry": {
    "username": {
      "type": "text",
      "defaultValue": "",
      "validators": ["required"]
    }
  }
}
```

Registry contains: - type - defaultValue - base validators - metadata
(acceptEnter, etc.)

Registry does NOT contain: - layout structure - conditional logic

------------------------------------------------------------------------

### Layout Example

``` json
{
  "layout": [
    {
      "type": "section",
      "id": "basic",
      "children": [
        { "type": "field", "key": "username" }
      ]
    }
  ]
}
```

Layout defines render order only.

------------------------------------------------------------------------

## 3. Dirty / Touched as Plugin

Dirty must compare against normalized value committed to store.

### Correct Flow

1.  Build registry
2.  Initialize state from default
3.  Hydrate (if any)
4.  Normalize and commit
5.  Snapshot committed values

Dirty = currentValue !== snapshotValue

Never compare against: - Raw hydrate input - Default registry value (in
update mode)

------------------------------------------------------------------------

## 4. Clear All Strategy

Two possible modes:

Reset to snapshot: - value = initialSnapshot - dirty = false - touched =
false

Reset to registry default: - value = defaultValue - dirty recalculated

ClearAll must reset value and meta state consistently.

------------------------------------------------------------------------

## 5. Rule Engine Behavior

Rules must follow lifecycle:

Compile → Validate reference → Subscribe → Execute

If rule reference invalid: - Add warning - Disable rule - Do NOT fail
silently

Optional strict mode: - strictRule = true → semantic error throws

------------------------------------------------------------------------

## 6. Enter → Focus Next Plugin

This must be implemented as a plugin.

Core must expose: - getFieldOrder() - focusField(key) -
getFieldMeta(key) - isFieldFocusable(key)

Plugin logic:

-   On Enter key
-   If field.acceptEnter = true → ignore
-   If shiftKey → ignore
-   Otherwise → preventDefault + focus next field

Skip: - hidden fields - disabled fields - unmounted fields

End-of-form behavior configurable: - submit - do nothing

------------------------------------------------------------------------

## 7. Core Responsibility Summary

Core should only handle: - State store - Registry - Layout traversal -
Lifecycle hooks - Plugin system

Core should NOT handle: - Dirty logic - Rule execution details - Enter
navigation - Complex UX behavior

Those belong to plugins.

------------------------------------------------------------------------

## 8. Design Philosophy

-   Registry = Source of truth for field definition
-   Layout = Pure render tree
-   Rules = Behavior layer
-   Plugins = Optional enhancements
-   AJV = Structural guard
-   Custom validator = Semantic guard

Goal: Keep core minimal. Keep behavior modular. Avoid silent failures.
