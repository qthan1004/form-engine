# utils — Guide

> Pure utility functions. Zero dependencies, framework-agnostic.

## Overview

`utils` provides essential helper functions used across `form-core`, `form-engine`, and `form-plugins`. All functions are pure, stateless, and have no external dependencies.

## Architecture

```
utils/
├── deepClone.ts          ← Deep clone objects/arrays
├── getValueByPath.ts     ← Get nested value by dot-path
├── setValueByPath.ts     ← Set nested value by dot-path (immutable)
├── isEmpty.ts            ← Check if value is empty
├── isEqual.ts            ← Deep equality comparison
├── __tests__/            ← Unit tests
└── index.ts              ← Barrel export
```

## API Reference

### `deepClone<T>(value: T): T`

Creates a deep copy of any value (objects, arrays, primitives).

```typescript
import { deepClone } from "./utils";

const original = { user: { name: "Alice", tags: ["admin"] } };
const clone = deepClone(original);

clone.user.name = "Bob";
clone.user.tags.push("editor");

original.user.name; // "Alice" — unchanged
original.user.tags; // ["admin"] — unchanged
```

---

### `getValueByPath(obj: Record<string, any>, path: string): any`

Gets a nested value using dot notation.

```typescript
import { getValueByPath } from "./utils";

const data = { user: { address: { city: "Hanoi" } } };

getValueByPath(data, "user.address.city"); // "Hanoi"
getValueByPath(data, "user.phone");        // undefined
getValueByPath(data, "missing.path");      // undefined (safe)
```

---

### `setValueByPath(obj: Record<string, any>, path: string, value: any): Record<string, any>`

Returns a **new object** with the value set at the given path. Does not mutate the original.

```typescript
import { setValueByPath } from "./utils";

const data = { user: { name: "Alice" } };
const updated = setValueByPath(data, "user.email", "alice@example.com");

// updated = { user: { name: "Alice", email: "alice@example.com" } }
// data is unchanged
```

---

### `isEmpty(value: any): boolean`

Checks if a value is "empty" (null, undefined, empty string, empty array, empty object).

```typescript
import { isEmpty } from "./utils";

isEmpty(null);        // true
isEmpty(undefined);   // true
isEmpty("");          // true
isEmpty([]);          // true
isEmpty({});          // true
isEmpty(0);           // false (0 is a valid value)
isEmpty(false);       // false
isEmpty("hello");     // false
isEmpty([1, 2]);      // false
```

---

### `isEqual(a: any, b: any): boolean`

Deep equality comparison for primitives, objects, and arrays.

```typescript
import { isEqual } from "./utils";

isEqual(1, 1);                           // true
isEqual("hello", "hello");               // true
isEqual({ a: 1 }, { a: 1 });            // true
isEqual([1, 2, 3], [1, 2, 3]);          // true
isEqual({ a: { b: 1 } }, { a: { b: 1 } }); // true

isEqual({ a: 1 }, { a: 2 });            // false
isEqual([1, 2], [1, 3]);                 // false
isEqual(null, undefined);                // false
```

## Testing

```bash
npx vitest run src/utils/__tests__/
```

All utilities have comprehensive unit tests covering edge cases.
