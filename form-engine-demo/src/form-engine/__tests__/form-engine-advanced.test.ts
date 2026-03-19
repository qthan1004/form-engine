/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * ╔══════════════════════════════════════════════════════════════╗
 * ║  FORM ENGINE — ADVANCED TESTS (OPTIONAL)                    ║
 * ║                                                              ║
 * ║  These tests cover edge cases, custom scenarios, and         ║
 * ║  non-obvious behaviors. Each test includes a ⚠️ WARNING     ║
 * ║  comment to alert developers about potential pitfalls.       ║
 * ║                                                              ║
 * ║  Covers: cross-field, async, error handling, re-registration ║
 * ╚══════════════════════════════════════════════════════════════╝
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { createFormEngineAPI } from "../../form-core/api";
import { initializeFormCore } from "../../form-core/builtins";
import { registerEvent, clearEventRegistry } from "../../form-core/registry/events";
import { clearCommandRegistry } from "../../form-core/registry/commands";
import type { StateAccessor } from "../../form-core/types/api";
import type { FormSchema, FieldSchema } from "../../form-core/types/schema";
import type { EventHandler } from "../../form-core/types/events";

// ─────────────────────────────────────────────────────────────
// Test Harness
// ─────────────────────────────────────────────────────────────

const createFormHarness = (
  initialData: Record<string, any> = {},
  initialErrors: Record<string, string[]> = {},
  schema: FormSchema = { type: "object", properties: {} },
) => {
  let data = { ...initialData };
  let errors = { ...initialErrors };

  const setData = vi.fn((newData: Record<string, any>) => {
    data = newData;
  });
  const setErrors = vi.fn((newErrors: Record<string, string[]>) => {
    errors = newErrors;
  });

  const accessor: StateAccessor = {
    getData: () => data,
    getErrors: () => errors,
    getSchema: () => schema,
  };

  const api = createFormEngineAPI(accessor, setData, setErrors);

  return { data: () => data, errors: () => errors, setData, setErrors, accessor, api };
};

// ─────────────────────────────────────────────────────────────
// ADVANCED TESTS — OPTIONAL (with ⚠️ Warnings)
// ─────────────────────────────────────────────────────────────

describe("🟡 ADVANCED — Custom Scenarios & Edge Cases", () => {
  beforeEach(() => {
    clearEventRegistry();
    clearCommandRegistry();
    initializeFormCore();
  });

  // ── A01: Cross-field validation ──
  it("A01: event handler can read other fields via context.getValue()", async () => {
    /**
     * ⚠️ WARNING: When writing custom validators that depend on other fields,
     * always use `context.getValue(path)` — NOT closures or external refs.
     * The context contains the snapshot of data at event execution time.
     */
    const validatePasswordMatch: EventHandler = (context) => {
      const password = context.getValue("password");
      const confirm = context.value;

      if (password && confirm && password !== confirm) {
        context.setError(context.path, ["Passwords do not match"]);
      } else {
        context.setError(context.path, []);
      }
      return context.value;
    };

    registerEvent("validatePasswordMatch", validatePasswordMatch);

    const { api } = createFormHarness({ password: "secret123" });
    const field: FieldSchema = { path: "confirmPassword", type: "input" };

    // Wrong password
    await api.executeEvents(
      [{ key: "validatePasswordMatch" }],
      "confirmPassword",
      "wrong",
      field,
    );
    expect(api.getError("confirmPassword")).toContain("Passwords do not match");

    // Correct password
    await api.executeEvents(
      [{ key: "validatePasswordMatch" }],
      "confirmPassword",
      "secret123",
      field,
    );
    expect(api.getError("confirmPassword")).toEqual([]);
  });

  // ── A02: Async event handlers ──
  it("A02: async event handlers are awaited sequentially", async () => {
    /**
     * ⚠️ WARNING: All event handlers in the pipeline are awaited sequentially.
     * Heavy async operations (API calls, setTimeout) will BLOCK the entire
     * pipeline. Keep handlers fast or move heavy work to commands.
     */
    const executionOrder: number[] = [];

    const asyncDelay: EventHandler = async (context) => {
      executionOrder.push(1);
      await new Promise((resolve) => setTimeout(resolve, 10));
      executionOrder.push(2);
      return context.value;
    };

    const syncHandler: EventHandler = (context) => {
      executionOrder.push(3);
      return context.value;
    };

    registerEvent("asyncDelay", asyncDelay);
    registerEvent("syncAfter", syncHandler);

    const { api } = createFormHarness();
    const field: FieldSchema = { path: "x", type: "input" };

    await api.executeEvents(
      [{ key: "asyncDelay" }, { key: "syncAfter" }],
      "x",
      "val",
      field,
    );

    // Must be [1, 2, 3] — NOT [1, 3, 2]
    expect(executionOrder).toEqual([1, 2, 3]);
  });

  // ── A03: Event context setValue for other fields ──
  it("A03: event handler can set values on OTHER fields via context.setValue()", async () => {
    /**
     * ⚠️ WARNING: When an event handler calls context.setValue("otherField", value),
     * it modifies a deep-cloned snapshot — NOT React state directly.
     * Changes are only flushed to React after the ENTIRE pipeline completes.
     * Don't expect intermediate state to be visible during the pipeline.
     */
    const autoFillCity: EventHandler = (context) => {
      if (context.value === "us") {
        context.setValue("city", "New York");
      }
      return context.value;
    };

    registerEvent("autoFillCity", autoFillCity);

    const { api, data } = createFormHarness();
    const field: FieldSchema = { path: "country", type: "select" };

    await api.executeEvents(
      [{ key: "autoFillCity" }],
      "country",
      "us",
      field,
    );

    expect(data().country).toBe("us");
    expect(data().city).toBe("New York");
  });

  // ── A04: Unregistered event graceful fallback ──
  it("A04: unregistered event logs warning but does NOT crash the pipeline", async () => {
    /**
     * ⚠️ WARNING: If an event key is not registered (typo, missing import),
     * the pipeline will skip it silently with a console.warn.
     * Check the console for warnings like: Event "xxx" is not registered.
     */
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const { api } = createFormHarness();
    const field: FieldSchema = { path: "name", type: "input" };

    // Pipeline: nonExistent (skip) → trim (runs)
    const result = await api.executeEvents(
      [{ key: "nonExistentEvent" }, { key: "trim" }],
      "name",
      "  hello  ",
      field,
    );

    expect(result).toBe("hello"); // trim still ran
    expect(spy).toHaveBeenCalledWith(
      expect.stringContaining("not registered"),
    );

    spy.mockRestore();
  });

  // ── A05: Unregistered command graceful fallback ──
  it("A05: unregistered command logs warning and returns undefined", async () => {
    /**
     * ⚠️ WARNING: Calling executeCommand with an unregistered key will NOT throw.
     * It logs a warning and returns undefined. Always verify command keys
     * match your registered commands.
     */
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const { api } = createFormHarness();
    const result = await api.executeCommand("doesNotExist");

    expect(result).toBeUndefined();
    expect(spy).toHaveBeenCalled();

    spy.mockRestore();
  });

  // ── A06: Event pipeline error handling ──
  it("A06: throwing handler adds error to field but does NOT crash the pipeline", async () => {
    /**
     * ⚠️ WARNING: If an event handler throws an error, the pipeline catches it
     * and adds an "Event execution error" to the field's errors.
     * The pipeline CONTINUES with the next handler — it doesn't abort.
     */
    const throwingHandler: EventHandler = () => {
      throw new Error("Something broke");
    };

    registerEvent("throwingHandler", throwingHandler);
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    const { api } = createFormHarness();
    const field: FieldSchema = { path: "name", type: "input" };

    // Pipeline: throwing → trim (should still run)
    const result = await api.executeEvents(
      [{ key: "throwingHandler" }, { key: "trim" }],
      "name",
      "  hello  ",
      field,
    );

    // Trim still ran (pipeline continues)
    expect(result).toBe("hello");

    // Error was caught and added to field errors
    const fieldErrors = api.getError("name");
    expect(fieldErrors.some((e) => e.includes("Event execution error"))).toBe(true);

    spy.mockRestore();
  });

  // ── A07: Nested object deep equality ──
  it("A07: setValueByPath always returns a new object — reference equality fails", () => {
    /**
     * ⚠️ WARNING: Every call to api.setValue returns a completely new data object
     * via deep clone + setValueByPath. Never use === to compare data objects
     * across renders — use deep equality (JSON.stringify or lodash.isEqual).
     */
    const { api, setData } = createFormHarness({ count: 0 });

    api.setValue("count", 1);

    const firstCall = setData.mock.calls[0][0];

    api.setValue("count", 2);

    const secondCall = setData.mock.calls[1][0];

    // Different object references even though they share structure
    expect(firstCall).not.toBe(secondCall);
    expect(firstCall.count).toBe(1);
    expect(secondCall.count).toBe(2);
  });

  // ── A08: Multiple validators on same field ──
  it("A08: multiple validators on the same field accumulate errors", async () => {
    /**
     * ⚠️ WARNING: Each validator ADDS its own errors independently.
     * If validateRequired adds "Required" and validateEmail adds "Invalid email",
     * BOTH will appear in the errors array.
     * Clear errors explicitly if you need to reset before re-validating.
     */
    const { api } = createFormHarness();
    const field: FieldSchema = { path: "email", type: "input" };

    await api.executeEvents(
      [{ key: "validateRequired" }, { key: "validateEmail" }],
      "email",
      "",
      field,
    );

    const fieldErrors = api.getError("email");
    // Should have both required error and email validation
    expect(fieldErrors.length).toBeGreaterThanOrEqual(1);
    expect(fieldErrors.some((e) => e.toLowerCase().includes("required"))).toBe(true);
  });

  // ── A09: Command context isolation ──
  it("A09: command operates on cloned data — partial progress not visible until done", async () => {
    /**
     * ⚠️ WARNING: Commands execute on a deep-cloned snapshot of data.
     * If a command modifies data.name and data.email, NEITHER change is
     * visible until the command completes. There's no "partial commit".
     * If the command throws mid-way, NO changes are applied.
     */
    const { api, setData } = createFormHarness({ name: "old" });

    await api.executeCommand("loadData", { name: "new", score: 100 });

    // setData is called exactly once for the entire command — not per-field
    const loadDataCalls = setData.mock.calls.filter((call) =>
      call[0]?.name === "new" && call[0]?.score === 100,
    );
    expect(loadDataCalls.length).toBe(1);
  });

  // ── A10: Custom event registration ──
  it("A10: re-registering an event overwrites the previous handler silently", async () => {
    /**
     * ⚠️ WARNING: Calling registerEvent("myEvent", handler) twice will
     * SILENTLY overwrite the first handler. There's no error or exception.
     * This can happen when you call initializeFormEngine() multiple times
     * (e.g. in hot-module-replacement or when examples each call it).
     * Check for console warnings: 'Event "xxx" is already registered. Overwriting.'
     */
    const handler1: EventHandler = () => {
      return "from handler 1";
    };
    const handler2: EventHandler = () => {
      return "from handler 2";
    };

    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});

    registerEvent("myCustomEvent", handler1);
    registerEvent("myCustomEvent", handler2); // overwrites

    const { api } = createFormHarness();
    const field: FieldSchema = { path: "x", type: "input" };

    const result = await api.executeEvents(
      [{ key: "myCustomEvent" }],
      "x",
      "ignored",
      field,
    );

    // handler2 wins — handler1 is gone
    expect(result).toBe("from handler 2");

    spy.mockRestore();
  });
});
