/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * ╔══════════════════════════════════════════════════════════════╗
 * ║  FORM ENGINE — EDGE CASE TESTS                              ║
 * ║                                                              ║
 * ║  Tests for null/undefined values, data loading/clearing,     ║
 * ║  late schema, and defensive behavior.                        ║
 * ║                                                              ║
 * ║  These catch scenarios users hit in production:              ║
 * ║  - API returns null fields                                   ║
 * ║  - Schema loads after mount (async)                          ║
 * ║  - clearForm after partial input                             ║
 * ║  - loadData replaces vs merges                               ║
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
// Test Harness
// ─────────────────────────────────────────────────────────────

const createFormHarness = (
  initialData: Record<string, any> = {},
  initialErrors: Record<string, string[]> = {},
  schemaOrFn: FormSchema | (() => FormSchema) = { type: "object", properties: {} },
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
    getSchema: () =>
      typeof schemaOrFn === "function" ? schemaOrFn() : schemaOrFn,
  };

  const api = createFormEngineAPI(accessor, setData, setErrors);

  return {
    data: () => data,
    errors: () => errors,
    setData,
    setErrors,
    api,
    // Allow external mutation to simulate React state updates
    setDataDirect: (d: Record<string, any>) => { data = d; },
    setErrorsDirect: (e: Record<string, string[]>) => { errors = e; },
  };
};

// ─────────────────────────────────────────────────────────────
// NULL / UNDEFINED VALUE HANDLING
// ─────────────────────────────────────────────────────────────

describe("🟠 EDGE CASE — Null & Undefined Value Handling", () => {
  beforeEach(() => {
    clearEventRegistry();
    clearCommandRegistry();
    initializeFormCore();
  });

  it("E01: setValue with null value — field stores null", () => {
    const { api, data } = createFormHarness();

    api.setValue("name", null);

    expect(data().name).toBeNull();
  });

  it("E02: setValue with undefined value — field stores undefined", () => {
    const { api, data } = createFormHarness();

    api.setValue("name", undefined);

    expect(data()).toHaveProperty("name");
    expect(data().name).toBeUndefined();
  });

  it("E03: getValue on null field returns null, not crash", () => {
    const { api } = createFormHarness({ name: null });

    expect(api.getValue("name")).toBeNull();
  });

  it("E04: getValue on deeply nested null object returns default", () => {
    const { api } = createFormHarness({ user: null });

    // user is null → user.profile would crash without safe access
    expect(api.getValue("user.profile.name")).toBeUndefined();
  });

  it("E05: setValue on path where parent is null — creates intermediate object", () => {
    const { api, data } = createFormHarness({ user: null });

    api.setValue("user.name", "John");

    expect(data().user.name).toBe("John");
  });

  it("E06: executeEvents with null value — events handle gracefully", async () => {
    const { api, data } = createFormHarness();
    const field: FieldSchema = { path: "name", type: "input" };

    // trim on null should not crash
    await api.executeEvents(
      [{ key: "trim" }],
      "name",
      null,
      field,
    );

    // trim returns null as-is (it can only trim strings)
    expect(data()).toHaveProperty("name");
  });

  it("E07: executeEvents with undefined value — events handle gracefully", async () => {
    const { api } = createFormHarness();
    const field: FieldSchema = { path: "name", type: "input" };

    const result = await api.executeEvents(
      [{ key: "trim" }],
      "name",
      undefined,
      field,
    );

    // Should not crash — trim on undefined returns undefined (expected)
    expect(result).toBeUndefined();
  });

  it("E08: validateRequired with null value — reports required error", async () => {
    const { api } = createFormHarness();
    const field: FieldSchema = { path: "name", type: "input" };

    await api.executeEvents(
      [{ key: "validateRequired" }],
      "name",
      null,
      field,
    );

    expect(api.getError("name").length).toBeGreaterThan(0);
  });

  it("E09: validateRequired with undefined value — reports required error", async () => {
    const { api } = createFormHarness();
    const field: FieldSchema = { path: "name", type: "input" };

    await api.executeEvents(
      [{ key: "validateRequired" }],
      "name",
      undefined,
      field,
    );

    expect(api.getError("name").length).toBeGreaterThan(0);
  });

  it("E10: setError with empty array on field that has no errors — no crash", () => {
    const { api } = createFormHarness();

    // Field never had errors — clearing should be safe
    api.setError("nonExistent", []);
    expect(api.getError("nonExistent")).toEqual([]);
  });
});

// ─────────────────────────────────────────────────────────────
// DATA LOADING (loadData / mergeData)
// ─────────────────────────────────────────────────────────────

describe("🟠 EDGE CASE — Data Loading & Hydration", () => {
  beforeEach(() => {
    clearEventRegistry();
    clearCommandRegistry();
    initializeFormCore();
  });

  it("E11: loadData replaces ALL existing data (not merge)", async () => {
    const { api, data } = createFormHarness({ oldField: "old" });

    await api.executeCommand("loadData", { newField: "new" });

    // loadData does setData(payload) — completely replaces
    expect(data().newField).toBe("new");
    expect(data().oldField).toBeUndefined();
  });

  it("E12: mergeData preserves existing and adds new fields", async () => {
    const { api, data } = createFormHarness({ existing: "keep" });

    await api.executeCommand("mergeData", { added: "new" });

    expect(data().existing).toBe("keep");
    expect(data().added).toBe("new");
  });

  it("E13: mergeData with overlapping keys — new value wins", async () => {
    const { api, data } = createFormHarness({ name: "old" });

    await api.executeCommand("mergeData", { name: "updated" });

    expect(data().name).toBe("updated");
  });

  it("E14: loadData with null payload — data becomes null", async () => {
    /**
     * ⚠️ WARNING: loadData does `context.setData(payload)` directly.
     * If API returns null, form data becomes null and getValue will crash.
     * Always validate API response before passing to loadData.
     */
    const { api, data } = createFormHarness({ name: "old" });

    await api.executeCommand("loadData", null);

    // data is now null — this is the actual behavior
    expect(data()).toBeNull();
  });

  it("E15: loadData with undefined payload — data becomes undefined", async () => {
    /**
     * ⚠️ WARNING: Same as null — always guard against undefined API responses.
     */
    const { api, data } = createFormHarness({ name: "old" });

    await api.executeCommand("loadData", undefined);

    expect(data()).toBeUndefined();
  });

  it("E16: loadData with empty object — clears all fields", async () => {
    const { api, data } = createFormHarness({ name: "John", age: 28 });

    await api.executeCommand("loadData", {});

    expect(data()).toEqual({});
  });

  it("E17: setValue after loadData — value persists on new data", async () => {
    const { api, data } = createFormHarness();

    // Load initial data
    await api.executeCommand("loadData", { name: "John" });

    // Then user changes a field
    api.setValue("email", "john@test.com");

    expect(data().name).toBe("John");
    expect(data().email).toBe("john@test.com");
  });

  it("E18: loadData with nested objects — deep structure preserved", async () => {
    const { api } = createFormHarness();

    await api.executeCommand("loadData", {
      user: {
        profile: { name: "John", age: 28 },
        settings: { theme: "dark" },
      },
    });

    expect(api.getValue("user.profile.name")).toBe("John");
    expect(api.getValue("user.settings.theme")).toBe("dark");
  });
});

// ─────────────────────────────────────────────────────────────
// DATA CLEARING (clearForm / resetForm)
// ─────────────────────────────────────────────────────────────

describe("🟠 EDGE CASE — Data Clearing & Reset", () => {
  beforeEach(() => {
    clearEventRegistry();
    clearCommandRegistry();
    initializeFormCore();
  });

  it("E19: clearForm after partial input — all fields gone", async () => {
    const { api, data, errors } = createFormHarness();

    // User fills some fields
    api.setValue("name", "John");
    api.setValue("email", "john@test.com");
    api.setError("name", ["too short"]);

    // Then clears
    await api.executeCommand("clearForm");

    expect(data()).toEqual({});
    expect(errors()).toEqual({});
  });

  it("E20: clearForm on already empty form — no crash", async () => {
    const { api, data, errors } = createFormHarness();

    await api.executeCommand("clearForm");

    expect(data()).toEqual({});
    expect(errors()).toEqual({});
  });

  it("E21: resetForm with initialData — restores to initial state", async () => {
    const { api, data, errors } = createFormHarness();

    // User dirties the form
    api.setValue("name", "dirty value");
    api.setError("name", ["some error"]);

    // Reset with initial data
    await api.executeCommand("resetForm", {
      initialData: { name: "clean", email: "clean@test.com" },
    });

    expect(data().name).toBe("clean");
    expect(data().email).toBe("clean@test.com");
    expect(errors()).toEqual({});
  });

  it("E22: resetForm without payload — clears to empty (like clearForm)", async () => {
    const { api, data, errors } = createFormHarness({ name: "old" });
    api.setError("name", ["error"]);

    await api.executeCommand("resetForm");

    expect(data()).toEqual({});
    expect(errors()).toEqual({});
  });

  it("E23: setValue after clearForm — value works on clean state", async () => {
    const { api, data } = createFormHarness({ name: "old" });

    await api.executeCommand("clearForm");
    api.setValue("freshField", "fresh value");

    expect(data().freshField).toBe("fresh value");
    expect(data().name).toBeUndefined();
  });

  it("E24: clearForm then loadData — fresh data loads correctly", async () => {
    const { api, data } = createFormHarness({
      dirty: "old data",
      stale: "stale data",
    });

    await api.executeCommand("clearForm");
    await api.executeCommand("loadData", {
      fresh: "new data",
    });

    expect(data().fresh).toBe("new data");
    expect(data().dirty).toBeUndefined();
    expect(data().stale).toBeUndefined();
  });
});

// ─────────────────────────────────────────────────────────────
// LATE SCHEMA / EMPTY SCHEMA
// ─────────────────────────────────────────────────────────────

describe("🟠 EDGE CASE — Late Schema & Empty Schema", () => {
  beforeEach(() => {
    clearEventRegistry();
    clearCommandRegistry();
    initializeFormCore();
  });

  it("E25: setValue works even with empty schema (no rows)", () => {
    const { api, data } = createFormHarness({}, {}, { type: "object", properties: {} });

    api.setValue("name", "John");
    expect(data().name).toBe("John");
  });

  it("E26: executeEvents works even before schema is fully loaded", async () => {
    // Schema starts empty, gets populated later (like async loading)
    let schema: FormSchema = { type: "object", properties: {} };
    const { api, data } = createFormHarness({}, {}, () => schema);
    const field: FieldSchema = { path: "name", type: "input" };

    // Run events before schema is populated — should still work
    await api.executeEvents(
      [{ key: "trim" }],
      "name",
      "  hello  ",
      field,
    );

    expect(data().name).toBe("hello");

    // Now populate schema (simulating async load)
    schema = {
      type: "object",
      properties: {
        name: {
          type: "input",
          required: true,
          events: [{ key: "validateRequired" }],
        },
      },
    };

    // API still works with the new schema
    expect(api.getValue("name")).toBe("hello");
  });

  it("E27: validateAll with empty schema — no errors (no fields to validate)", async () => {
    const { api, errors } = createFormHarness({}, {}, { type: "object", properties: {} });

    await api.executeCommand("validateAll");

    expect(errors()).toEqual({});
  });

  it("E28: validateAll with schema containing fields without events — no crash", async () => {
    const schema: FormSchema = {
      type: "object",
      properties: {
        name: {
          type: "input",
          label: "Name",
          // No events defined at all
        },
      },
    };

    const { api, errors } = createFormHarness({}, {}, schema);

    await api.executeCommand("validateAll");

    // No events → no errors → no crash
    expect(errors()).toEqual({});
  });
});

// ─────────────────────────────────────────────────────────────
// RAPID FIRE / STATE CONSISTENCY
// ─────────────────────────────────────────────────────────────

describe("🟠 EDGE CASE — Rapid State Changes & Consistency", () => {
  beforeEach(() => {
    clearEventRegistry();
    clearCommandRegistry();
    initializeFormCore();
  });

  it("E29: rapid setValue on same field — last value wins", () => {
    const { api, data } = createFormHarness();

    api.setValue("name", "A");
    api.setValue("name", "B");
    api.setValue("name", "C");

    expect(data().name).toBe("C");
  });

  it("E30: setValue with empty string — stores empty string (not null/undefined)", () => {
    const { api, data } = createFormHarness({ name: "John" });

    api.setValue("name", "");

    expect(data().name).toBe("");
    expect(data().name).not.toBeNull();
    expect(data().name).not.toBeUndefined();
  });

  it("E31: setValue with 0 — stores 0 (falsy but valid)", () => {
    const { api, data } = createFormHarness();

    api.setValue("count", 0);

    expect(data().count).toBe(0);
    expect(data().count).not.toBeUndefined();
  });

  it("E32: setValue with false — stores false (falsy but valid)", () => {
    const { api, data } = createFormHarness();

    api.setValue("active", false);

    expect(data().active).toBe(false);
    expect(data().active).not.toBeUndefined();
  });

  it("E33: setValue with array value — stores array correctly", () => {
    const { api, data } = createFormHarness();

    api.setValue("tags", ["react", "typescript"]);

    expect(data().tags).toEqual(["react", "typescript"]);
  });

  it("E34: setValue with object value — stores object correctly", () => {
    const { api, data } = createFormHarness();

    api.setValue("address", { street: "123 Main", city: "NY" });

    expect(data().address).toEqual({ street: "123 Main", city: "NY" });
  });

  it("E35: executeEvents then immediate setValue — no data loss", async () => {
    const { api, data } = createFormHarness();
    const field: FieldSchema = { path: "name", type: "input" };

    // Run events on one field
    await api.executeEvents([{ key: "trim" }], "name", "  John  ", field);

    // Immediately set another field
    api.setValue("email", "john@test.com");

    expect(data().name).toBe("John");
    expect(data().email).toBe("john@test.com");
  });
});
