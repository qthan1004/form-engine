/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * ╔══════════════════════════════════════════════════════════════╗
 * ║  FORM ENGINE — BASIC REGRESSION TESTS (MUST PASS)          ║
 * ║                                                              ║
 * ║  These tests verify the CRITICAL operations of the form      ║
 * ║  engine. If ANY test in this file fails, the form engine     ║
 * ║  is fundamentally broken and must be fixed immediately.      ║
 * ║                                                              ║
 * ║  Covers: setValue, onChange, events, validation, commands     ║
 * ╚══════════════════════════════════════════════════════════════╝
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { createFormEngineAPI } from "../../form-core/api";
import { initializeFormCore } from "../../form-core/builtins";
import { clearEventRegistry } from "../../form-core/registry/events";
import { clearCommandRegistry } from "../../form-core/registry/commands";
import type { StateAccessor } from "../../form-core/types/api";
import type { FormSchema, FieldSchema } from "../../form-core/types/schema";

// ─────────────────────────────────────────────────────────────
// Test Harness — simulates React's useState + useRef pattern
// ─────────────────────────────────────────────────────────────

/**
 * Creates a mock form environment that mimics how React state works.
 * - `data` / `errors` are mutable vars (like React state)
 * - `setData` / `setErrors` are spied callbacks (like React setters)
 * - `accessor` always returns the LATEST state (like useRef.current)
 */
const createFormHarness = (
  initialData: Record<string, any> = {},
  initialErrors: Record<string, string[]> = {},
) => {
  let data = { ...initialData };
  let errors = { ...initialErrors };

  const setData = vi.fn((newData: Record<string, any>) => {
    data = newData;
  });
  const setErrors = vi.fn((newErrors: Record<string, string[]>) => {
    errors = newErrors;
  });

  const schema: FormSchema = { type: "object", properties: {} };

  const accessor: StateAccessor = {
    getData: () => data,
    getErrors: () => errors,
    getSchema: () => schema,
  };

  const api = createFormEngineAPI(accessor, setData, setErrors);

  return { data: () => data, errors: () => errors, setData, setErrors, accessor, api };
};

// ─────────────────────────────────────────────────────────────
// BASIC TESTS — MUST PASS
// ─────────────────────────────────────────────────────────────

describe("🔴 BASIC — Form Engine Critical Operations", () => {
  beforeEach(() => {
    clearEventRegistry();
    clearCommandRegistry();
    initializeFormCore();
  });

  // ── 1. setValue updates data ──
  it("B01: setValue updates data and triggers setData callback", () => {
    const { api, setData, data } = createFormHarness();

    api.setValue("name", "John");

    expect(setData).toHaveBeenCalled();
    expect(data().name).toBe("John");
  });

  // ── 2. setValue triggers onChange callback ──
  it("B02: setValue calls the setData callback with complete new data object", () => {
    const { api, setData } = createFormHarness({ existing: "value" });

    api.setValue("name", "John");

    expect(setData).toHaveBeenCalledWith(
      expect.objectContaining({ existing: "value", name: "John" }),
    );
  });

  // ── 3. setValue works with nested paths ──
  it("B03: setValue works with nested dot-notation paths", () => {
    const { api, data } = createFormHarness();

    api.setValue("user.profile.name", "John");

    expect(data().user.profile.name).toBe("John");
  });

  // ── 4. executeEvents preserves new value (THE onChange BUG) ──
  it("B04: executeEvents does NOT overwrite the new value with stale data", async () => {
    const { api, data } = createFormHarness();
    const field: FieldSchema = {
      path: "name",
      type: "input",
      events: [{ key: "trim" }],
    };

    // Simulate what handleFieldChange does:
    // Call executeEvents with a new value — it should persist
    await api.executeEvents([{ key: "trim" }], "name", "John", field);

    // The value "John" must be in the data — NOT overwritten by stale {}
    expect(data().name).toBe("John");
  });

  // ── 5. executeEvents with trim ──
  it("B05: executeEvents with trim transforms and persists the value", async () => {
    const { api, data } = createFormHarness();
    const field: FieldSchema = { path: "name", type: "input" };

    const result = await api.executeEvents(
      [{ key: "trim" }],
      "name",
      "  hello  ",
      field,
    );

    expect(result).toBe("hello");
    expect(data().name).toBe("hello");
  });

  // ── 6. executeEvents with transform chain ──
  it("B06: chained events (trim → lowercase) produce correct final value", async () => {
    const { api, data } = createFormHarness();
    const field: FieldSchema = { path: "email", type: "input" };

    const result = await api.executeEvents(
      [{ key: "trim" }, { key: "lowercase" }],
      "email",
      "  HELLO@TEST.COM  ",
      field,
    );

    expect(result).toBe("hello@test.com");
    expect(data().email).toBe("hello@test.com");
  });

  // ── 7. Multiple setValue calls persist all values ──
  it("B07: multiple sequential setValue calls preserve all fields", () => {
    const { api, data } = createFormHarness();

    api.setValue("firstName", "John");
    api.setValue("lastName", "Doe");
    api.setValue("email", "john@test.com");

    expect(data().firstName).toBe("John");
    expect(data().lastName).toBe("Doe");
    expect(data().email).toBe("john@test.com");
  });

  // ── 8. setError / getError ──
  it("B08: setError sets errors, getError retrieves them, and clearing works", () => {
    const { api } = createFormHarness();

    // Set errors
    api.setError("name", ["This field is required"]);
    expect(api.getError("name")).toEqual(["This field is required"]);

    // Clear errors
    api.setError("name", []);
    expect(api.getError("name")).toEqual([]);
  });

  // ── 9. validateRequired adds error for empty value ──
  it("B09: validateRequired adds error when value is empty", async () => {
    const { api } = createFormHarness();
    const field: FieldSchema = { path: "name", type: "input" };

    await api.executeEvents(
      [{ key: "validateRequired" }],
      "name",
      "",
      field,
    );

    expect(api.getError("name")).toContain("This field is required");
  });

  // ── 10. validateRequired clears for non-empty ──
  it("B10: validateRequired does NOT add error when value is present", async () => {
    const { api } = createFormHarness();
    const field: FieldSchema = { path: "name", type: "input" };

    await api.executeEvents(
      [{ key: "validateRequired" }],
      "name",
      "John",
      field,
    );

    expect(api.getError("name")).toEqual([]);
  });

  // ── 11. Custom validation messages from schema ──
  it("B11: validationMessages in schema override default error message", async () => {
    const { api } = createFormHarness();
    const field: FieldSchema = {
      path: "email",
      type: "input",
      validationMessages: { validateRequired: "Vui lòng nhập email" },
    };

    await api.executeEvents(
      [{ key: "validateRequired" }],
      "email",
      "",
      field,
    );

    expect(api.getError("email")).toContain("Vui lòng nhập email");
    expect(api.getError("email")).not.toContain("This field is required");
  });

  // ── 12. clearForm command ──
  it("B12: clearForm command resets data and errors to empty objects", async () => {
    const { api, data, errors } = createFormHarness({
      name: "John",
      email: "john@test.com",
    });
    api.setError("name", ["required"]);

    await api.executeCommand("clearForm");

    expect(data()).toEqual({});
    expect(errors()).toEqual({});
  });

  // ── 13. loadData command ──
  it("B13: loadData command merges data into the form", async () => {
    const { api, data } = createFormHarness();

    await api.executeCommand("loadData", {
      name: "John",
      age: 28,
    });

    expect(data().name).toBe("John");
    expect(data().age).toBe(28);
  });

  // ── 14. validateAll command ──
  it("B14: validateAll command triggers validation on all required fields", async () => {
    const schema: FormSchema = {
      type: "object",
      properties: {
        name: {
          type: "input",
          required: true,
          events: [{ key: "validateRequired", trigger: "submit" }],
        },
        email: {
          type: "input",
          required: true,
          events: [{ key: "validateRequired", trigger: "submit" }],
        },
      },
    };

    let data: Record<string, any> = {};
    let errors: Record<string, string[]> = {};
    const accessor: StateAccessor = {
      getData: () => data,
      getErrors: () => errors,
      getSchema: () => schema,
    };
    const api = createFormEngineAPI(
      accessor,
      (d) => { data = d; },
      (e) => { errors = e; },
    );

    await api.executeCommand("validateAll");

    expect(api.getError("name").length).toBeGreaterThan(0);
    expect(api.getError("email").length).toBeGreaterThan(0);
  });

  // ── 15. Events don't overwrite other fields ──
  it("B15: setting field A via events does NOT erase field B", async () => {
    const { api, data } = createFormHarness({ existingField: "keep me" });
    const field: FieldSchema = {
      path: "newField",
      type: "input",
      events: [{ key: "trim" }],
    };

    await api.executeEvents(
      [{ key: "trim" }],
      "newField",
      "  new value  ",
      field,
    );

    expect(data().newField).toBe("new value");
    expect(data().existingField).toBe("keep me");
  });

  // ── 16. Deep clone isolation ──
  it("B16: getData() returns a clone — mutating it does NOT affect internal state", () => {
    const { api } = createFormHarness({ safe: "original" });

    const snapshot = api.getData();
    snapshot.safe = "MUTATED";

    expect(api.getValue("safe")).toBe("original");
  });
});
