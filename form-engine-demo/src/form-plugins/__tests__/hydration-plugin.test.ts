/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * HydrationPlugin Unit Tests
 *
 * Tests the per-instance hydration plugin:
 * - install, hydrate, reset, clearAll
 * - isDirty, getDirtyFields
 * - isTouched, markTouched, getTouchedFields
 * - setInitialValues, getInitialValues
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { createHydrationPlugin } from "../hydration";
import type { HydrationPluginInstance } from "../hydration";
import type { FormEngineAPI, StateAccessor } from "../../form-core";

// Helper to create a mock form environment
const createMockForm = (initialData: Record<string, any> = {}) => {
  let data = { ...initialData };
  let errors: Record<string, string[]> = {};

  const setData = vi.fn((newData: Record<string, any>) => {
    data = newData;
  });
  const setErrors = vi.fn((newErrors: Record<string, string[]>) => {
    errors = newErrors;
  });

  const accessor: StateAccessor = {
    getData: () => data,
    getErrors: () => errors,
    getSchema: () => ({ type: "object", properties: {} }),
  };

  // Minimal mock API (plugin doesn't use most API methods)
  const api: FormEngineAPI = {
    getValue: (path: string) => data[path],
    setValue: (path: string, value: any) => { data[path] = value; },
    getError: (path: string) => errors[path] || [],
    setError: (path: string, errs: string[]) => { errors[path] = errs; },
    getData: () => ({ ...data }),
    getErrors: () => ({ ...errors }),
    executeEvents: vi.fn(),
    executeCommand: vi.fn(),
    emit: vi.fn(),
    on: vi.fn(() => vi.fn()),
  };

  return { data: () => data, errors: () => errors, setData, setErrors, accessor, api };
};

describe("createHydrationPlugin", () => {
  let plugin: HydrationPluginInstance;

  beforeEach(() => {
    plugin = createHydrationPlugin();
  });

  it("should have name 'hydration'", () => {
    expect(plugin.name).toBe("hydration");
  });

  it("should throw if methods called before install", () => {
    expect(() => plugin.hydrate({})).toThrow("[HydrationPlugin] Plugin not installed");
    expect(() => plugin.reset()).toThrow("[HydrationPlugin] Plugin not installed");
    expect(() => plugin.clearAll()).toThrow("[HydrationPlugin] Plugin not installed");
  });

  describe("install", () => {
    it("should snapshot current data as initialValues", () => {
      const mock = createMockForm({ name: "John", email: "john@test.com" });
      plugin.install(mock.api, mock.accessor, mock.setData, mock.setErrors);

      expect(plugin.getInitialValues()).toEqual({ name: "John", email: "john@test.com" });
    });

    it("should start with no dirty or touched fields", () => {
      const mock = createMockForm({ name: "John" });
      plugin.install(mock.api, mock.accessor, mock.setData, mock.setErrors);

      expect(plugin.isDirty()).toBe(false);
      expect(plugin.isTouched()).toBe(false);
      expect(plugin.getDirtyFields()).toEqual([]);
      expect(plugin.getTouchedFields()).toEqual([]);
    });
  });

  describe("hydrate", () => {
    it("should replace form data atomically", () => {
      const mock = createMockForm({ name: "John" });
      plugin.install(mock.api, mock.accessor, mock.setData, mock.setErrors);

      const newData = { name: "Jane", email: "jane@test.com", age: 30 };
      plugin.hydrate(newData);

      expect(mock.setData).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Jane", email: "jane@test.com", age: 30 }),
      );
    });

    it("should reset errors on hydrate", () => {
      const mock = createMockForm({ name: "" });
      plugin.install(mock.api, mock.accessor, mock.setData, mock.setErrors);

      plugin.hydrate({ name: "Jane" });
      expect(mock.setErrors).toHaveBeenCalledWith({});
    });

    it("should update initialValues to hydrated data", () => {
      const mock = createMockForm({ name: "John" });
      plugin.install(mock.api, mock.accessor, mock.setData, mock.setErrors);

      plugin.hydrate({ name: "Jane", email: "jane@test.com" });
      expect(plugin.getInitialValues()).toEqual({ name: "Jane", email: "jane@test.com" });
    });

    it("should reset dirty and touched after hydrate", () => {
      const mock = createMockForm({ name: "John" });
      plugin.install(mock.api, mock.accessor, mock.setData, mock.setErrors);

      // Simulate some interaction
      plugin.markTouched("name");

      plugin.hydrate({ name: "Jane" });
      expect(plugin.isDirty()).toBe(false);
      expect(plugin.isTouched()).toBe(false);
    });
  });

  describe("reset", () => {
    it("should restore values to initialValues", () => {
      const mock = createMockForm({ name: "John", email: "john@test.com" });
      plugin.install(mock.api, mock.accessor, mock.setData, mock.setErrors);

      // Change data externally
      mock.setData({ name: "Changed", email: "changed@test.com" });

      plugin.reset();

      // Should restore to initial
      expect(mock.setData).toHaveBeenLastCalledWith(
        expect.objectContaining({ name: "John", email: "john@test.com" }),
      );
    });

    it("should clear errors on reset", () => {
      const mock = createMockForm({ name: "John" });
      plugin.install(mock.api, mock.accessor, mock.setData, mock.setErrors);

      plugin.reset();
      expect(mock.setErrors).toHaveBeenCalledWith({});
    });

    it("should reset dirty and touched on reset", () => {
      const mock = createMockForm({ name: "John" });
      plugin.install(mock.api, mock.accessor, mock.setData, mock.setErrors);

      plugin.markTouched("name");

      plugin.reset();
      expect(plugin.isDirty()).toBe(false);
      expect(plugin.isTouched()).toBe(false);
    });
  });

  describe("clearAll", () => {
    it("should clear all data", () => {
      const mock = createMockForm({ name: "John" });
      plugin.install(mock.api, mock.accessor, mock.setData, mock.setErrors);

      plugin.clearAll();
      expect(mock.setData).toHaveBeenCalledWith({});
    });

    it("should clear all errors", () => {
      const mock = createMockForm({ name: "John" });
      plugin.install(mock.api, mock.accessor, mock.setData, mock.setErrors);

      plugin.clearAll();
      expect(mock.setErrors).toHaveBeenCalledWith({});
    });

    it("should reset initialValues, dirty, and touched", () => {
      const mock = createMockForm({ name: "John" });
      plugin.install(mock.api, mock.accessor, mock.setData, mock.setErrors);

      plugin.markTouched("name");

      plugin.clearAll();
      expect(plugin.getInitialValues()).toEqual({});
      expect(plugin.isDirty()).toBe(false);
      expect(plugin.isTouched()).toBe(false);
    });
  });

  describe("dirty tracking", () => {
    it("should detect dirty field after markTouched with changed value", () => {
      const mock = createMockForm({ name: "John" });
      plugin.install(mock.api, mock.accessor, mock.setData, mock.setErrors);

      // Simulate external state change
      mock.setData({ name: "Jane" });

      // markTouched triggers dirty recompute for that field
      plugin.markTouched("name");

      expect(plugin.isDirty("name")).toBe(true);
      expect(plugin.isDirty()).toBe(true);
      expect(plugin.getDirtyFields()).toEqual(["name"]);
    });

    it("should not be dirty if value unchanged", () => {
      const mock = createMockForm({ name: "John" });
      plugin.install(mock.api, mock.accessor, mock.setData, mock.setErrors);

      plugin.markTouched("name");

      expect(plugin.isDirty("name")).toBe(false);
      expect(plugin.isDirty()).toBe(false);
    });

    it("should handle multiple dirty fields", () => {
      const mock = createMockForm({ name: "John", email: "john@test.com" });
      plugin.install(mock.api, mock.accessor, mock.setData, mock.setErrors);

      mock.setData({ name: "Jane", email: "jane@test.com" });
      plugin.markTouched("name");
      plugin.markTouched("email");

      expect(plugin.getDirtyFields()).toEqual(["name", "email"]);
    });

    it("should handle deep equality for objects", () => {
      const mock = createMockForm({ address: { city: "NYC", zip: "10001" } });
      plugin.install(mock.api, mock.accessor, mock.setData, mock.setErrors);

      // Same structure, same values
      mock.setData({ address: { city: "NYC", zip: "10001" } });
      plugin.markTouched("address");
      expect(plugin.isDirty("address")).toBe(false);

      // Different value
      mock.setData({ address: { city: "LA", zip: "90001" } });
      plugin.markTouched("address");
      expect(plugin.isDirty("address")).toBe(true);
    });

    it("should handle array equality", () => {
      const mock = createMockForm({ tags: ["a", "b"] });
      plugin.install(mock.api, mock.accessor, mock.setData, mock.setErrors);

      mock.setData({ tags: ["a", "b"] });
      plugin.markTouched("tags");
      expect(plugin.isDirty("tags")).toBe(false);

      mock.setData({ tags: ["a", "c"] });
      plugin.markTouched("tags");
      expect(plugin.isDirty("tags")).toBe(true);
    });
  });

  describe("touched tracking", () => {
    it("should mark field as touched", () => {
      const mock = createMockForm({ name: "John" });
      plugin.install(mock.api, mock.accessor, mock.setData, mock.setErrors);

      expect(plugin.isTouched("name")).toBe(false);

      plugin.markTouched("name");
      expect(plugin.isTouched("name")).toBe(true);
      expect(plugin.isTouched()).toBe(true);
    });

    it("should track multiple touched fields", () => {
      const mock = createMockForm({ name: "John", email: "john@test.com" });
      plugin.install(mock.api, mock.accessor, mock.setData, mock.setErrors);

      plugin.markTouched("name");
      plugin.markTouched("email");
      expect(plugin.getTouchedFields()).toEqual(["name", "email"]);
    });
  });

  describe("setInitialValues", () => {
    it("should update baseline without changing form data", () => {
      const mock = createMockForm({ name: "John" });
      plugin.install(mock.api, mock.accessor, mock.setData, mock.setErrors);

      // setData should not be called by setInitialValues
      const callCount = mock.setData.mock.calls.length;
      plugin.setInitialValues({ name: "Jane" });

      expect(mock.setData.mock.calls.length).toBe(callCount);
      expect(plugin.getInitialValues()).toEqual({ name: "Jane" });
    });

    it("should recompute dirty after updating initial values", () => {
      const mock = createMockForm({ name: "John" });
      plugin.install(mock.api, mock.accessor, mock.setData, mock.setErrors);

      // Current = "John", initial = "John" → not dirty
      expect(plugin.isDirty("name")).toBe(false);

      // Change initial to "Jane" → current "John" !== "Jane" → dirty
      plugin.setInitialValues({ name: "Jane" });
      expect(plugin.isDirty("name")).toBe(true);
    });
  });

  describe("per-instance isolation", () => {
    it("should not share state between instances", () => {
      const plugin1 = createHydrationPlugin();
      const plugin2 = createHydrationPlugin();

      const mock1 = createMockForm({ name: "Form1" });
      const mock2 = createMockForm({ name: "Form2" });

      plugin1.install(mock1.api, mock1.accessor, mock1.setData, mock1.setErrors);
      plugin2.install(mock2.api, mock2.accessor, mock2.setData, mock2.setErrors);

      expect(plugin1.getInitialValues()).toEqual({ name: "Form1" });
      expect(plugin2.getInitialValues()).toEqual({ name: "Form2" });

      plugin1.hydrate({ name: "Updated1" });
      expect(plugin1.getInitialValues()).toEqual({ name: "Updated1" });
      expect(plugin2.getInitialValues()).toEqual({ name: "Form2" }); // unchanged
    });
  });
});
