# Implementation Plan: Cleanup & Enhancement

## Current State

Investigation reveals that 3 high-priority features are **already implemented**:

| Feature | Status | Evidence |
|---------|:------:|---------|
| Schema Separation (`fields` + `layout`) | ✅ Done | `LayoutNode`, `LayoutSchema`, `FieldSchemaMap` types exist. Renderer uses `layoutSchema` prop + recursive `renderNode()`. All examples use new format. |
| Event Trigger Filtering (`change`/`blur`/`submit`) | ✅ Done | `EventTrigger` type exists. Renderer filters events in `handleFieldChange` and `handleFieldBlur`. `validateAll` respects `submit`/`always` triggers. |
| Touched-based error display | ✅ Done | Users can control per-field via `trigger` property on events. |

`RowSchema` is deprecated with **0 references** in source code.

## Remaining Work

### Phase 1: Doc & Type Cleanup

#### [MODIFY] form-core/types/schema.ts
- Remove deprecated `RowSchema` type (0 references in source)

#### [MODIFY] document/technical/event-command-pipeline.md
- Fix 2 references to `schema.rows` in Mermaid diagrams (lines 124, 174)

#### [MODIFY] document/en/form-core-guide.md & document/vi/form-core-guide.md
- Update `rows: [...]` examples → new `properties` + `layout` format

#### [MODIFY] document/en/form-engine-guide.md & document/vi/form-engine-guide.md  
- Update schema examples to use new format
- Add `trigger` property documentation to event examples

#### [MODIFY] form-engine/README.md & form-core/README.md
- Update all schema examples from old `rows` → new `properties` + `layoutSchema`
- Add trigger property documentation

---

### Phase 2: Test Coverage

#### [NEW] form-engine/__tests__/event-trigger.test.ts
Test cases:
1. Events with `trigger: "change"` — run on change, skip on blur/submit
2. Events with `trigger: "blur"` — run on blur, skip on change
3. Events with `trigger: "submit"` — run on validateAll only
4. Events with `trigger: "always"` — run on all triggers
5. Events without trigger — default to "change"
6. Mixed triggers on same field
7. `validateAll` runs submit + always events, skips change/blur-only events
8. Submit-only errors get cleared on next change

#### [NEW] form-engine/__tests__/layout-renderer.test.ts
Test cases:
1. Nested layout rendering (section > row > field)
2. Missing field reference → soft error message
3. Unknown layout type → soft error message
4. Empty elements array → renders without crash
5. Deep nesting (5+ levels)
6. Column layout rendering

---

### Phase 3: Remove RowSchema from tests

#### [MODIFY] form-engine/__tests__/*.test.ts
- Update any test schemas still using `rows` format → new format
- Verify all tests pass

---

## Verification

```bash
npx tsc --noEmit         # 0 errors
npx vitest run           # all tests pass
npm start                # dev server works
```

## Checklist

- [ ] Remove `RowSchema` from `schema.ts`
- [ ] Fix `event-command-pipeline.md` diagrams
- [ ] Update EN/VI guides with new schema format + trigger docs
- [ ] Update `form-engine/README.md` + `form-core/README.md`
- [ ] Add event trigger tests
- [ ] Add layout renderer tests
- [ ] Update existing test schemas if needed
- [ ] Verify all passes
