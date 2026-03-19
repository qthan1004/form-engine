/**
 * Unit Tests — form-core/builtins/validation
 */

import { describe, it, expect } from "vitest";
import { validateRequired } from "../builtins/validation/validateRequired";
import { validateEmail } from "../builtins/validation/validateEmail";
import { validateMinLength } from "../builtins/validation/validateMinLength";
import { validateMaxLength } from "../builtins/validation/validateMaxLength";
import { validateRange } from "../builtins/validation/validateRange";
import type { EventContext } from "../types/events";

/** Helper to create a mock EventContext */
function createMockContext(overrides: Partial<EventContext> = {}): EventContext {
  const errors: Record<string, string[]> = {};
  return {
    value: "",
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
    ...overrides,
  };
}

// ────────────────────────────────────────────────────────────
// validateRequired
// ────────────────────────────────────────────────────────────
describe("validateRequired", () => {
  it("adds error when value is empty string", async () => {
    const ctx = createMockContext({ value: "" });
    await validateRequired(ctx);
    expect(ctx.errors["field"]).toContain("This field is required");
  });

  it("adds error when value is null", async () => {
    const ctx = createMockContext({ value: null });
    await validateRequired(ctx);
    expect(ctx.errors["field"]).toContain("This field is required");
  });

  it("adds error when value is undefined", async () => {
    const ctx = createMockContext({ value: undefined });
    await validateRequired(ctx);
    expect(ctx.errors["field"]).toContain("This field is required");
  });

  it("clears error when value is provided", async () => {
    const ctx = createMockContext({ value: "hello" });
    // Pre-populate error
    ctx.errors["field"] = ["This field is required"];
    await validateRequired(ctx);
    expect(ctx.errors["field"]).not.toContain("This field is required");
  });

  it("uses custom error message from args", async () => {
    const ctx = createMockContext({ value: "" });
    await validateRequired(ctx, { message: "Bắt buộc" });
    expect(ctx.errors["field"]).toContain("Bắt buộc");
  });

  it("does not duplicate error messages", async () => {
    const ctx = createMockContext({ value: "" });
    await validateRequired(ctx);
    await validateRequired(ctx);
    const required = ctx.errors["field"].filter((e) => e === "This field is required");
    expect(required).toHaveLength(1);
  });
});

// ────────────────────────────────────────────────────────────
// validateEmail
// ────────────────────────────────────────────────────────────
describe("validateEmail", () => {
  it("passes valid email", () => {
    const ctx = createMockContext({ value: "user@example.com" });
    validateEmail(ctx);
    expect(ctx.errors["field"] || []).toHaveLength(0);
  });

  it("fails invalid email", () => {
    const ctx = createMockContext({ value: "not-an-email" });
    validateEmail(ctx);
    expect(ctx.errors["field"]).toContain("Please enter a valid email address");
  });

  it("skips validation for empty value", () => {
    const ctx = createMockContext({ value: "" });
    validateEmail(ctx);
    expect(ctx.errors["field"] || []).toHaveLength(0);
  });

  it("uses custom error message", () => {
    const ctx = createMockContext({ value: "bad" });
    validateEmail(ctx, { message: "Email invalid" });
    expect(ctx.errors["field"]).toContain("Email invalid");
  });

  it("clears error when corrected", () => {
    const ctx = createMockContext({ value: "bad" });
    validateEmail(ctx);
    expect(ctx.errors["field"]).toContain("Please enter a valid email address");

    // Correct the value
    ctx.value = "good@email.com";
    validateEmail(ctx);
    expect(ctx.errors["field"]).not.toContain("Please enter a valid email address");
  });
});

// ────────────────────────────────────────────────────────────
// validateMinLength
// ────────────────────────────────────────────────────────────
describe("validateMinLength", () => {
  it("passes when value meets minimum", () => {
    const ctx = createMockContext({ value: "hello" });
    validateMinLength(ctx, { minLength: 3 });
    expect(ctx.errors["field"] || []).toHaveLength(0);
  });

  it("fails when value is too short", () => {
    const ctx = createMockContext({ value: "ab" });
    validateMinLength(ctx, { minLength: 5 });
    expect(ctx.errors["field"]).toContain("Minimum length is 5 characters");
  });

  it("skips non-string values", () => {
    const ctx = createMockContext({ value: 42 });
    const result = validateMinLength(ctx, { minLength: 3 });
    expect(result).toBe(42);
  });

  it("clears error when corrected", () => {
    const ctx = createMockContext({ value: "ab" });
    validateMinLength(ctx, { minLength: 5 });
    expect(ctx.errors["field"].length).toBeGreaterThan(0);

    ctx.value = "abcdefgh";
    validateMinLength(ctx, { minLength: 5 });
    expect(ctx.errors["field"]).toHaveLength(0);
  });
});

// ────────────────────────────────────────────────────────────
// validateMaxLength
// ────────────────────────────────────────────────────────────
describe("validateMaxLength", () => {
  it("passes when value is within maximum", async () => {
    const ctx = createMockContext({ value: "abc" });
    await validateMaxLength(ctx, { max: 5 });
    expect(ctx.errors["field"] || []).toHaveLength(0);
  });

  it("fails when value exceeds maximum", async () => {
    const ctx = createMockContext({ value: "abcdef" });
    await validateMaxLength(ctx, { max: 3 });
    expect(ctx.errors["field"]).toContain("Maximum length is 3 characters");
  });

  it("skips empty values", async () => {
    const ctx = createMockContext({ value: "" });
    await validateMaxLength(ctx, { max: 5 });
    expect(ctx.errors["field"] || []).toHaveLength(0);
  });
});

// ────────────────────────────────────────────────────────────
// validateRange
// ────────────────────────────────────────────────────────────
describe("validateRange", () => {
  it("passes when value is within range", () => {
    const ctx = createMockContext({ value: 5 });
    validateRange(ctx, { min: 1, max: 10 });
    expect(ctx.errors["field"] || []).toHaveLength(0);
  });

  it("fails when value is below minimum", () => {
    const ctx = createMockContext({ value: 0 });
    validateRange(ctx, { min: 1, max: 10 });
    expect(ctx.errors["field"]).toContain("Value must be between 1 and 10");
  });

  it("fails when value is above maximum", () => {
    const ctx = createMockContext({ value: 11 });
    validateRange(ctx, { min: 1, max: 10 });
    expect(ctx.errors["field"]).toContain("Value must be between 1 and 10");
  });

  it("skips non-number values", () => {
    const ctx = createMockContext({ value: "not-a-number" });
    const result = validateRange(ctx, { min: 1, max: 10 });
    expect(result).toBe("not-a-number");
  });

  it("clears error when corrected", () => {
    const ctx = createMockContext({ value: 0 });
    validateRange(ctx, { min: 1, max: 10 });
    expect(ctx.errors["field"].length).toBeGreaterThan(0);

    ctx.value = 5;
    validateRange(ctx, { min: 1, max: 10 });
    expect(ctx.errors["field"]).toHaveLength(0);
  });
});
