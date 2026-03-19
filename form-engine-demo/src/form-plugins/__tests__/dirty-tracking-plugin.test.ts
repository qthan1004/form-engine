/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Dirty Tracking Plugin — Tests
 *
 * Tests the per-instance dirty tracking functionality:
 * - Snapshot at install time
 * - Track individual field changes
 * - Dirty/clean detection (primitives, objects, arrays)
 * - Reset snapshot
 * - Clear state
 * - Multi-form isolation
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { createFormEngineAPI } from "../../form-core/api";
import { initializeFormCore } from "../../form-core/builtins";
import { clearEventRegistry } from "../../form-core/registry/events";
import { clearCommandRegistry } from "../../form-core/registry/commands";
import type { StateAccessor } from "../../form-core/types/api";
import { createDirtyTracking } from "../dirty-tracking";

// ── Helper ──
const createHarness = (initialData: Record<string, any> = {}) => {
  let data = { ...initialData };
  let errors: Record<string, string[]> = {};
  const setData = vi.fn((d: Record<string, any>) => { data = d; });
  const setErrors = vi.fn((e: Record<string, string[]>) => { errors = e; });
  const accessor: StateAccessor = {
    getData: () => data,
    getErrors: () => ({ ...errors }),
    getSchema: () => ({ type: "object", properties: {} }),
  };
  const api = createFormEngineAPI(accessor, setData, setErrors);
  return { api, accessor, setData, setErrors, data: () => data };
};

// ─────────────────────────────────────────────────────────────
// TESTS
// ─────────────────────────────────────────────────────────────

describe("Dirty Tracking Plugin", () => {
  beforeEach(() => {
    clearEventRegistry();
    clearCommandRegistry();
    initializeFormCore();
  });

  // ── Install & Snapshot ──

  it("takes snapshot of initial data on install", () => {
    const { api, accessor, setData, setErrors } = createHarness({ name: "John" });
    const dirty = createDirtyTracking();
    dirty.install(api, accessor, setData, setErrors);

    expect(dirty.getInitialValue("name")).toBe("John");
    expect(dirty.getInitialData()).toEqual({ name: "John" });
  });

  it("initial snapshot is a deep clone — mutations don't affect it", () => {
    const { api, accessor, setData, setErrors } = createHarness({ name: "John" });
    const dirty = createDirtyTracking();
    dirty.install(api, accessor, setData, setErrors);

    // Mutate the form data externally
    api.setValue("name", "Jane");

    // Snapshot should still be the original
    expect(dirty.getInitialValue("name")).toBe("John");
  });

  // ── Track Changes ──

  it("trackChange detects dirty field (string)", () => {
    const { api, accessor, setData, setErrors } = createHarness({ name: "John" });
    const dirty = createDirtyTracking();
    dirty.install(api, accessor, setData, setErrors);

    dirty.trackChange("name", "Jane");

    expect(dirty.isDirty("name")).toBe(true);
  });

  it("trackChange detects clean field (same value)", () => {
    const { api, accessor, setData, setErrors } = createHarness({ name: "John" });
    const dirty = createDirtyTracking();
    dirty.install(api, accessor, setData, setErrors);

    dirty.trackChange("name", "John");

    expect(dirty.isDirty("name")).toBe(false);
  });

  it("trackChange handles reverting a change — back to clean", () => {
    const { api, accessor, setData, setErrors } = createHarness({ name: "John" });
    const dirty = createDirtyTracking();
    dirty.install(api, accessor, setData, setErrors);

    dirty.trackChange("name", "Jane");   // dirty
    expect(dirty.isDirty("name")).toBe(true);

    dirty.trackChange("name", "John");   // reverted → clean
    expect(dirty.isDirty("name")).toBe(false);
  });

  it("trackChange detects dirty for new field not in initial", () => {
    const { api, accessor, setData, setErrors } = createHarness({});
    const dirty = createDirtyTracking();
    dirty.install(api, accessor, setData, setErrors);

    dirty.trackChange("email", "test@test.com");

    expect(dirty.isDirty("email")).toBe(true);
  });

  it("trackChange with null/undefined — handles gracefully", () => {
    const { api, accessor, setData, setErrors } = createHarness({ name: "John" });
    const dirty = createDirtyTracking();
    dirty.install(api, accessor, setData, setErrors);

    dirty.trackChange("name", null);
    expect(dirty.isDirty("name")).toBe(true);

    dirty.trackChange("name", undefined);
    expect(dirty.isDirty("name")).toBe(true);
  });

  it("trackChange with objects — deep comparison", () => {
    const { api, accessor, setData, setErrors } = createHarness({
      address: { street: "123 Main", city: "NY" },
    });
    const dirty = createDirtyTracking();
    dirty.install(api, accessor, setData, setErrors);

    // Same structure → clean
    dirty.trackChange("address", { street: "123 Main", city: "NY" });
    expect(dirty.isDirty("address")).toBe(false);

    // Different → dirty
    dirty.trackChange("address", { street: "456 Oak", city: "LA" });
    expect(dirty.isDirty("address")).toBe(true);
  });

  it("trackChange with arrays — deep comparison", () => {
    const { api, accessor, setData, setErrors } = createHarness({
      tags: ["react", "typescript"],
    });
    const dirty = createDirtyTracking();
    dirty.install(api, accessor, setData, setErrors);

    dirty.trackChange("tags", ["react", "typescript"]);
    expect(dirty.isDirty("tags")).toBe(false);

    dirty.trackChange("tags", ["react", "vue"]);
    expect(dirty.isDirty("tags")).toBe(true);
  });

  // ── Form-level Dirty ──

  it("isDirtyForm returns true when any field is dirty", () => {
    const { api, accessor, setData, setErrors } = createHarness({ name: "John", email: "john@test.com" });
    const dirty = createDirtyTracking();
    dirty.install(api, accessor, setData, setErrors);

    expect(dirty.isDirtyForm()).toBe(false);

    dirty.trackChange("email", "changed@test.com");

    expect(dirty.isDirtyForm()).toBe(true);
  });

  it("isDirtyForm returns false when all fields are clean", () => {
    const { api, accessor, setData, setErrors } = createHarness({ name: "John" });
    const dirty = createDirtyTracking();
    dirty.install(api, accessor, setData, setErrors);

    dirty.trackChange("name", "Jane");
    expect(dirty.isDirtyForm()).toBe(true);

    dirty.trackChange("name", "John"); // revert
    expect(dirty.isDirtyForm()).toBe(false);
  });

  // ── getDirtyFields / getDirtyMap ──

  it("getDirtyFields returns only dirty field paths", () => {
    const { api, accessor, setData, setErrors } = createHarness({
      name: "John",
      email: "john@test.com",
      age: 28,
    });
    const dirty = createDirtyTracking();
    dirty.install(api, accessor, setData, setErrors);

    dirty.trackChange("name", "Jane");
    dirty.trackChange("email", "john@test.com"); // same → clean
    dirty.trackChange("age", 30);

    expect(dirty.getDirtyFields()).toEqual(
      expect.arrayContaining(["name", "age"]),
    );
    expect(dirty.getDirtyFields()).not.toContain("email");
  });

  it("getDirtyMap returns map of all tracked fields", () => {
    const { api, accessor, setData, setErrors } = createHarness({ name: "John" });
    const dirty = createDirtyTracking();
    dirty.install(api, accessor, setData, setErrors);

    dirty.trackChange("name", "Jane");
    dirty.trackChange("email", "new@test.com");

    const map = dirty.getDirtyMap();
    expect(map.name).toBe(true);
    expect(map.email).toBe(true);
  });

  // ── Reset Snapshot ──

  it("resetSnapshot without args uses current form data as new baseline", () => {
    const { api, accessor, setData, setErrors } = createHarness({ name: "John" });
    const dirty = createDirtyTracking();
    dirty.install(api, accessor, setData, setErrors);

    api.setValue("name", "Jane");
    dirty.trackChange("name", "Jane");
    expect(dirty.isDirtyForm()).toBe(true);

    dirty.resetSnapshot(); // current data = { name: "Jane" } becomes baseline

    dirty.trackChange("name", "Jane"); // same as new baseline
    expect(dirty.isDirty("name")).toBe(false);
    expect(dirty.isDirtyForm()).toBe(false);
  });

  it("resetSnapshot with data uses provided data as new baseline", () => {
    const { api, accessor, setData, setErrors } = createHarness({ name: "John" });
    const dirty = createDirtyTracking();
    dirty.install(api, accessor, setData, setErrors);

    dirty.resetSnapshot({ name: "Custom" });

    dirty.trackChange("name", "Custom");
    expect(dirty.isDirty("name")).toBe(false);

    dirty.trackChange("name", "Other");
    expect(dirty.isDirty("name")).toBe(true);
  });

  it("resetSnapshot clears dirty map", () => {
    const { api, accessor, setData, setErrors } = createHarness({ name: "John" });
    const dirty = createDirtyTracking();
    dirty.install(api, accessor, setData, setErrors);

    dirty.trackChange("name", "dirty");
    expect(dirty.getDirtyFields().length).toBe(1);

    dirty.resetSnapshot();
    expect(dirty.getDirtyFields().length).toBe(0);
    expect(dirty.isDirtyForm()).toBe(false);
  });

  // ── Clear ──

  it("clear resets all state to empty", () => {
    const { api, accessor, setData, setErrors } = createHarness({ name: "John" });
    const dirty = createDirtyTracking();
    dirty.install(api, accessor, setData, setErrors);

    dirty.trackChange("name", "dirty");

    dirty.clear();

    expect(dirty.isDirtyForm()).toBe(false);
    expect(dirty.getDirtyFields()).toEqual([]);
    expect(dirty.getInitialData()).toEqual({});
  });

  // ── Multi-instance Isolation ──

  it("two plugin instances have completely independent state", () => {
    const harness1 = createHarness({ name: "Alice" });
    const harness2 = createHarness({ name: "Bob" });

    const dirty1 = createDirtyTracking();
    const dirty2 = createDirtyTracking();

    dirty1.install(harness1.api, harness1.accessor, harness1.setData, harness1.setErrors);
    dirty2.install(harness2.api, harness2.accessor, harness2.setData, harness2.setErrors);

    dirty1.trackChange("name", "Changed");

    // Only dirty1 is dirty — dirty2 is isolated
    expect(dirty1.isDirty("name")).toBe(true);
    expect(dirty2.isDirty("name")).toBe(false);
    expect(dirty1.getInitialValue("name")).toBe("Alice");
    expect(dirty2.getInitialValue("name")).toBe("Bob");
  });

  // ── Untracked Field ──

  it("isDirty returns false for fields that were never tracked", () => {
    const { api, accessor, setData, setErrors } = createHarness({ name: "John" });
    const dirty = createDirtyTracking();
    dirty.install(api, accessor, setData, setErrors);

    expect(dirty.isDirty("neverTracked")).toBe(false);
  });
});
