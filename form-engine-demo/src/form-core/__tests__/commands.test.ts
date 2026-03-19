/**
 * Unit Tests — form-core/builtins/commands
 */

import { describe, it, expect, vi } from "vitest";
import {
  clearForm,
  resetErrors,
  resetForm,
  loadData,
  mergeData,
  setValue,
  setError,
} from "../builtins/commands/formCommands";
import { submit } from "../builtins/commands/submit";
import type { CommandContext } from "../types/commands";

/** Helper to create a mock CommandContext */
function createMockCommandContext(
  overrides: Partial<CommandContext> = {},
): CommandContext {
  return {
    data: {},
    errors: {},
    schema: { type: "object", properties: {} },
    setValue: vi.fn(),
    setError: vi.fn(),
    getValue: vi.fn(),
    getError: vi.fn().mockReturnValue([]),
    setData: vi.fn(),
    setErrors: vi.fn(),
    executeEvents: vi.fn(),
    executeCommand: vi.fn(),
    ...overrides,
  };
}

// ────────────────────────────────────────────────────────────
// clearForm
// ────────────────────────────────────────────────────────────
describe("clearForm", () => {
  it("clears all data and errors", async () => {
    const ctx = createMockCommandContext({
      data: { name: "Alice" },
      errors: { name: ["err"] },
    });
    await clearForm(ctx);
    expect(ctx.setData).toHaveBeenCalledWith({});
    expect(ctx.setErrors).toHaveBeenCalledWith({});
  });
});

// ────────────────────────────────────────────────────────────
// resetErrors
// ────────────────────────────────────────────────────────────
describe("resetErrors", () => {
  it("resets all errors", async () => {
    const ctx = createMockCommandContext({
      errors: { a: ["err1"], b: ["err2"] },
    });
    await resetErrors(ctx);
    expect(ctx.setErrors).toHaveBeenCalledWith({});
  });
});

// ────────────────────────────────────────────────────────────
// resetForm
// ────────────────────────────────────────────────────────────
describe("resetForm", () => {
  it("resets data and errors to empty", async () => {
    const ctx = createMockCommandContext();
    await resetForm(ctx);
    expect(ctx.setData).toHaveBeenCalledWith({});
    expect(ctx.setErrors).toHaveBeenCalledWith({});
  });

  it("resets data to initial values if provided", async () => {
    const ctx = createMockCommandContext();
    await resetForm(ctx, { initialData: { name: "Default" } });
    expect(ctx.setData).toHaveBeenCalledWith({ name: "Default" });
  });
});

// ────────────────────────────────────────────────────────────
// loadData
// ────────────────────────────────────────────────────────────
describe("loadData", () => {
  it("loads data into the form", async () => {
    const ctx = createMockCommandContext();
    await loadData(ctx, { name: "Bob", age: 25 });
    expect(ctx.setData).toHaveBeenCalledWith({ name: "Bob", age: 25 });
  });
});

// ────────────────────────────────────────────────────────────
// mergeData
// ────────────────────────────────────────────────────────────
describe("mergeData", () => {
  it("merges new data with existing", async () => {
    const ctx = createMockCommandContext({
      data: { name: "Alice", age: 30 },
    });
    await mergeData(ctx, { age: 31, city: "HCM" });
    expect(ctx.setData).toHaveBeenCalledWith({
      name: "Alice",
      age: 31,
      city: "HCM",
    });
  });
});

// ────────────────────────────────────────────────────────────
// setValue
// ────────────────────────────────────────────────────────────
describe("setValue", () => {
  it("sets a value at a specific path", async () => {
    const ctx = createMockCommandContext();
    await setValue(ctx, { path: "name", value: "Charlie" });
    expect(ctx.setValue).toHaveBeenCalledWith("name", "Charlie");
  });
});

// ────────────────────────────────────────────────────────────
// setError
// ────────────────────────────────────────────────────────────
describe("setError", () => {
  it("sets errors at a specific path", async () => {
    const ctx = createMockCommandContext();
    await setError(ctx, { path: "email", errors: ["Invalid email"] });
    expect(ctx.setError).toHaveBeenCalledWith("email", ["Invalid email"]);
  });
});

// ────────────────────────────────────────────────────────────
// submit
// ────────────────────────────────────────────────────────────
describe("submit", () => {
  it("calls onSuccess when no errors", async () => {
    const onSuccess = vi.fn();
    const ctx = createMockCommandContext({
      data: { name: "Alice" },
      errors: {},
      executeCommand: vi.fn(), // validateAll is a no-op
    });
    await submit(ctx, { onSuccess });
    expect(ctx.executeCommand).toHaveBeenCalledWith("validateAll");
    expect(onSuccess).toHaveBeenCalledWith({ name: "Alice" });
  });

  it("calls onError when errors exist", async () => {
    const onSuccess = vi.fn();
    const onError = vi.fn();
    const ctx = createMockCommandContext({
      data: { name: "" },
      errors: { name: ["required"] },
      executeCommand: vi.fn(),
    });
    await submit(ctx, { onSuccess, onError });
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith({ name: ["required"] });
  });
});
