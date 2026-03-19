/**
 * Unit Tests — form-core/builtins/transforms
 */

import { describe, it, expect } from "vitest";
import { trim } from "../builtins/transforms/trim";
import { lowercase } from "../builtins/transforms/lowercase";
import { uppercase } from "../builtins/transforms/uppercase";
import { toNumber } from "../builtins/transforms/toNumber";
import { format } from "../builtins/transforms/format";
import { clearErrors } from "../builtins/transforms/clearErrors";
import type { EventContext } from "../types/events";

/** Helper to create a mock EventContext */
function createMockContext(value: any): EventContext {
  const errors: Record<string, string[]> = {};
  return {
    value,
    data: {},
    errors,
    path: "field",
    setValue: () => {},
    setError: (path: string, errs: string[]) => {
      errors[path] = errs;
    },
    getValue: () => undefined,
    getError: (path: string) => errors[path] || [],
    executeCommand: async () => {},
  };
}

// ────────────────────────────────────────────────────────────
// trim
// ────────────────────────────────────────────────────────────
describe("trim", () => {
  it("trims whitespace from both ends", async () => {
    const ctx = createMockContext("  hello  ");
    expect(await trim(ctx)).toBe("hello");
  });

  it("returns non-string values unchanged", async () => {
    const ctx = createMockContext(42);
    expect(await trim(ctx)).toBe(42);
  });

  it("handles empty string", async () => {
    const ctx = createMockContext("   ");
    expect(await trim(ctx)).toBe("");
  });
});

// ────────────────────────────────────────────────────────────
// lowercase
// ────────────────────────────────────────────────────────────
describe("lowercase", () => {
  it("converts to lowercase", async () => {
    const ctx = createMockContext("HeLLo WoRLd");
    expect(await lowercase(ctx)).toBe("hello world");
  });

  it("returns non-string values unchanged", async () => {
    const ctx = createMockContext(123);
    expect(await lowercase(ctx)).toBe(123);
  });
});

// ────────────────────────────────────────────────────────────
// uppercase
// ────────────────────────────────────────────────────────────
describe("uppercase", () => {
  it("converts to uppercase", async () => {
    const ctx = createMockContext("hello");
    expect(await uppercase(ctx)).toBe("HELLO");
  });

  it("returns non-string values unchanged", async () => {
    const ctx = createMockContext(null);
    expect(await uppercase(ctx)).toBeNull();
  });
});

// ────────────────────────────────────────────────────────────
// toNumber
// ────────────────────────────────────────────────────────────
describe("toNumber", () => {
  it("converts string to number", () => {
    const ctx = createMockContext("42");
    expect(toNumber(ctx)).toBe(42);
  });

  it("converts float string to number", () => {
    const ctx = createMockContext("3.14");
    expect(toNumber(ctx)).toBeCloseTo(3.14);
  });

  it("returns number unchanged", () => {
    const ctx = createMockContext(99);
    expect(toNumber(ctx)).toBe(99);
  });

  it("returns original value for non-parseable string", () => {
    const ctx = createMockContext("abc");
    expect(toNumber(ctx)).toBe("abc");
  });

  it("returns falsy value unchanged", () => {
    const ctx = createMockContext("");
    expect(toNumber(ctx)).toBe("");
  });
});

// ────────────────────────────────────────────────────────────
// format
// ────────────────────────────────────────────────────────────
describe("format", () => {
  it("formats to lowercase", () => {
    const ctx = createMockContext("HELLO");
    expect(format(ctx, { style: "lowercase" })).toBe("hello");
  });

  it("formats to uppercase", () => {
    const ctx = createMockContext("hello");
    expect(format(ctx, { style: "uppercase" })).toBe("HELLO");
  });

  it("formats to capitalize", () => {
    const ctx = createMockContext("hELLO");
    expect(format(ctx, { style: "capitalize" })).toBe("Hello");
  });

  it("formats to title case", () => {
    const ctx = createMockContext("hello world");
    expect(format(ctx, { style: "title" })).toBe("Hello World");
  });

  it("returns value unchanged for unknown style", () => {
    const ctx = createMockContext("hello");
    expect(format(ctx, { style: "unknown" })).toBe("hello");
  });

  it("returns non-string values unchanged", () => {
    const ctx = createMockContext(42);
    expect(format(ctx, { style: "lowercase" })).toBe(42);
  });

  it("returns value when no style provided", () => {
    const ctx = createMockContext("hello");
    expect(format(ctx, {})).toBe("hello");
  });
});

// ────────────────────────────────────────────────────────────
// clearErrors
// ────────────────────────────────────────────────────────────
describe("clearErrors", () => {
  it("clears all errors for the current path", async () => {
    const ctx = createMockContext("anything");
    ctx.errors["field"] = ["error1", "error2"];
    await clearErrors(ctx);
    expect(ctx.errors["field"]).toEqual([]);
  });
});
