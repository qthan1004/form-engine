# utils — Hướng dẫn sử dụng

> Các hàm tiện ích thuần. Không phụ thuộc, không framework.

## Tổng quan

`utils` cung cấp các hàm helper thiết yếu được dùng xuyên suốt `form-core`, `form-engine`, và `form-plugins`. Tất cả đều là hàm thuần, không trạng thái, không phụ thuộc bên ngoài.

## Kiến trúc

```
utils/
├── deepClone.ts          ← Deep clone objects/arrays
├── getValueByPath.ts     ← Lấy giá trị theo dot-path
├── setValueByPath.ts     ← Set giá trị theo dot-path (immutable)
├── isEmpty.ts            ← Kiểm tra giá trị rỗng
├── isEqual.ts            ← So sánh deep equality
├── __tests__/            ← Unit tests
└── index.ts              ← Barrel export
```

## Tham chiếu API

### `deepClone<T>(value: T): T`

Tạo bản sao sâu của bất kỳ giá trị nào (objects, arrays, primitives).

```typescript
import { deepClone } from "./utils";

const original = { user: { name: "Alice", tags: ["admin"] } };
const clone = deepClone(original);

clone.user.name = "Bob";
clone.user.tags.push("editor");

original.user.name; // "Alice" — không thay đổi
original.user.tags; // ["admin"] — không thay đổi
```

---

### `getValueByPath(obj: Record<string, any>, path: string): any`

Lấy giá trị lồng nhau bằng dot notation.

```typescript
import { getValueByPath } from "./utils";

const data = { user: { address: { city: "Hà Nội" } } };

getValueByPath(data, "user.address.city"); // "Hà Nội"
getValueByPath(data, "user.phone");        // undefined
getValueByPath(data, "missing.path");      // undefined (an toàn)
```

---

### `setValueByPath(obj: Record<string, any>, path: string, value: any): Record<string, any>`

Trả về **object mới** với giá trị được set tại path. Không mutate object gốc.

```typescript
import { setValueByPath } from "./utils";

const data = { user: { name: "Alice" } };
const updated = setValueByPath(data, "user.email", "alice@example.com");

// updated = { user: { name: "Alice", email: "alice@example.com" } }
// data không thay đổi
```

---

### `isEmpty(value: any): boolean`

Kiểm tra giá trị có "rỗng" hay không (null, undefined, chuỗi rỗng, mảng rỗng, object rỗng).

```typescript
import { isEmpty } from "./utils";

isEmpty(null);        // true
isEmpty(undefined);   // true
isEmpty("");          // true
isEmpty([]);          // true
isEmpty({});          // true
isEmpty(0);           // false (0 là giá trị hợp lệ)
isEmpty(false);       // false
isEmpty("hello");     // false
isEmpty([1, 2]);      // false
```

---

### `isEqual(a: any, b: any): boolean`

So sánh sâu (deep equality) cho primitives, objects, và arrays.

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

## Chạy Tests

```bash
npx vitest run src/utils/__tests__/
```

Tất cả utilities đều có unit tests toàn diện bao gồm các edge cases.
