/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  createFieldDependencies,
  type FieldDependenciesPlugin,
} from "../field-dependencies";
import type { FormSchema } from "../../form-core";
import type { FormEngineAPI, StateAccessor } from "../../form-core";

// ── Test Helpers ──────────────────────────────────────────────

function createMockApi(): FormEngineAPI {
  const listeners: Record<string, Array<(...args: any[]) => void>> = {};
  return {
    getValue: vi.fn(),
    setValue: vi.fn(),
    getData: vi.fn(() => ({})),
    setData: vi.fn(),
    getError: vi.fn(() => []),
    setError: vi.fn(),
    getErrors: vi.fn(() => ({})),
    executeEvents: vi.fn(),
    executeCommand: vi.fn(),
    on: vi.fn((event: string, handler: (...args: any[]) => void) => {
      if (!listeners[event]) listeners[event] = [];
      listeners[event].push(handler);
    }),
    emit: vi.fn((event: string, ...args: any[]) => {
      (listeners[event] || []).forEach((h) => h(...args));
    }),
  } as unknown as FormEngineAPI;
}

function createMockAccessor(data: Record<string, any>, errors: Record<string, string[]> = {}): StateAccessor {
  return {
    getData: () => data,
    getErrors: () => errors,
    getSchema: () => testSchema,
  } as unknown as StateAccessor;
}

// ── Test Schema ──────────────────────────────────────────────

const testSchema: FormSchema = {
  type: "object",
  properties: {
    country: {
      type: "select",
      label: "Country",
      options: [
        { label: "United States", value: "us" },
        { label: "United Kingdom", value: "uk" },
        { label: "Canada", value: "ca" },
      ],
    },
    city: {
      type: "select",
      label: "City",
      placeholder: "Select city",
      options: [
        { label: "New York", value: "New York" },
        { label: "Los Angeles", value: "Los Angeles" },
        { label: "Chicago", value: "Chicago" },
        { label: "London", value: "London" },
        { label: "Manchester", value: "Manchester" },
        { label: "Toronto", value: "Toronto" },
        { label: "Vancouver", value: "Vancouver" },
      ],
      dependencies: {
        watch: "country",
        filterOptions: {
          mapping: {
            us: ["New York", "Los Angeles", "Chicago"],
            uk: ["London", "Manchester"],
            ca: ["Toronto", "Vancouver"],
          },
        },
        clearOnChange: true,
        disableWhenEmpty: true,
        emptyPlaceholder: "Please select a country first",
      },
    },
    region: {
      type: "input",
      label: "Region",
      dependencies: {
        watch: "country",
        setValue: {
          mapping: { us: "North America", uk: "Europe", ca: "North America" },
          fallback: "Other",
        },
      },
    },
    standalone: {
      type: "input",
      label: "No Dependencies",
    },
  },
};

// ── Tests ─────────────────────────────────────────────────────

describe("FieldDependencies Plugin", () => {
  let plugin: FieldDependenciesPlugin;

  beforeEach(() => {
    plugin = createFieldDependencies(testSchema);
  });

  // ── hasDependents / getDependents ──

  describe("hasDependents / getDependents", () => {
    it("returns true for fields that have dependents", () => {
      expect(plugin.hasDependents("country")).toBe(true);
    });

    it("returns false for fields with no dependents", () => {
      expect(plugin.hasDependents("city")).toBe(false);
      expect(plugin.hasDependents("standalone")).toBe(false);
      expect(plugin.hasDependents("nonexistent")).toBe(false);
    });

    it("lists all dependent field paths", () => {
      const deps = plugin.getDependents("country");
      expect(deps).toContain("city");
      expect(deps).toContain("region");
      expect(deps).toHaveLength(2);
    });
  });

  // ── resolve (filterOptions) ──

  describe("resolve — filterOptions", () => {
    it("filters options based on source value", () => {
      const overrides = plugin.resolve("city", { country: "us" });

      expect(overrides).toBeDefined();
      expect(overrides!.options).toHaveLength(3);
      expect(overrides!.options!.map((o) => o.value)).toEqual([
        "New York",
        "Los Angeles",
        "Chicago",
      ]);
    });

    it("returns different options for different source values", () => {
      const uk = plugin.resolve("city", { country: "uk" });
      expect(uk!.options).toHaveLength(2);
      expect(uk!.options!.map((o) => o.value)).toEqual([
        "London",
        "Manchester",
      ]);
    });

    it("returns empty options when source value has no mapping entry", () => {
      const overrides = plugin.resolve("city", { country: "de" });
      expect(overrides!.options).toEqual([]);
    });

    it("returns empty options when source is empty", () => {
      const overrides = plugin.resolve("city", {});
      expect(overrides!.options).toEqual([]);
    });

    it("returns undefined for fields without dependencies", () => {
      const overrides = plugin.resolve("standalone", { country: "us" });
      expect(overrides).toBeUndefined();
    });
  });

  // ── resolve (disableWhenEmpty) ──

  describe("resolve — disableWhenEmpty", () => {
    it("disables field when source is empty", () => {
      const overrides = plugin.resolve("city", {});
      expect(overrides!.disabled).toBe(true);
    });

    it("enables field when source has value", () => {
      const overrides = plugin.resolve("city", { country: "us" });
      expect(overrides!.disabled).toBe(false);
    });
  });

  // ── resolve (emptyPlaceholder) ──

  describe("resolve — emptyPlaceholder", () => {
    it("shows custom placeholder when source is empty", () => {
      const overrides = plugin.resolve("city", {});
      expect(overrides!.placeholder).toBe("Please select a country first");
    });

    it("does not override placeholder when source has value", () => {
      const overrides = plugin.resolve("city", { country: "us" });
      expect(overrides!.placeholder).toBeUndefined();
    });
  });

  // ── resolve (setValue) ──

  describe("resolve — setValue", () => {
    it("returns mapped value for source", () => {
      const overrides = plugin.resolve("region", { country: "us" });
      expect(overrides!.value).toBe("North America");
    });

    it("returns fallback for unmapped source value", () => {
      const overrides = plugin.resolve("region", { country: "de" });
      expect(overrides!.value).toBe("Other");
    });

    it("does not set value when source is empty", () => {
      const overrides = plugin.resolve("region", {});
      expect(overrides!.value).toBeUndefined();
    });
  });

  // ── resolveAll ──

  describe("resolveAll", () => {
    it("resolves all dependent fields at once", () => {
      const all = plugin.resolveAll({ country: "ca" });

      expect(Object.keys(all)).toContain("city");
      expect(Object.keys(all)).toContain("region");
      expect(all["city"].options).toHaveLength(2);
      expect(all["region"].value).toBe("North America");
    });

    it("does not include fields without dependencies", () => {
      const all = plugin.resolveAll({ country: "us" });
      expect(all["standalone"]).toBeUndefined();
      expect(all["country"]).toBeUndefined();
    });
  });

  // ── handleChange ──

  describe("handleChange", () => {
    let mockApi: FormEngineAPI;
    let setData: ReturnType<typeof vi.fn>;
    let setErrors: ReturnType<typeof vi.fn>;

    beforeEach(() => {
      mockApi = createMockApi();
      setData = vi.fn();
      setErrors = vi.fn();

      const accessor = createMockAccessor(
        { country: "us", city: "New York" },
        { city: [] },
      );

      plugin.install(mockApi, accessor, setData as any, setErrors as any);
    });

    it("clears dependent value when clearOnChange is true", () => {
      plugin.handleChange("country", "uk", { country: "uk", city: "New York" });

      expect(setData).toHaveBeenCalled();
      const newData = setData.mock.calls[0][0];
      expect(newData.city).toBeUndefined();
    });

    it("returns list of modified paths", () => {
      const modified = plugin.handleChange("country", "uk", {
        country: "uk",
        city: "New York",
      });

      expect(modified).toContain("city");
    });

    it("returns empty array when source has no dependents", () => {
      const modified = plugin.handleChange("standalone", "foo", {
        standalone: "foo",
      });

      expect(modified).toEqual([]);
    });

    it("clears errors for cleared fields", () => {
      plugin.handleChange("country", "uk", {
        country: "uk",
        city: "New York",
      });

      expect(setErrors).toHaveBeenCalled();
      const newErrors = setErrors.mock.calls[0][0];
      expect(newErrors["city"]).toBeUndefined();
    });
  });

  // ── Hydration coordination ──

  describe("hydration coordination", () => {
    it("does NOT trigger clearOnChange during hydration", () => {
      const mockApi = createMockApi();
      const setData = vi.fn();
      const setErrors = vi.fn();
      const accessor = createMockAccessor({});

      plugin.install(mockApi, accessor, setData, setErrors);

      // Simulate hydration event
      (mockApi.emit as any)("form:hydrate", {
        country: "us",
        city: "New York",
      });

      // setData should NOT be called to clear city
      expect(setData).not.toHaveBeenCalled();
    });

    it("resolves correctly after hydration data is loaded", () => {
      const hydratedData = { country: "us", city: "New York" };

      const overrides = plugin.resolve("city", hydratedData);
      expect(overrides!.options).toHaveLength(3);
      expect(overrides!.disabled).toBe(false);
    });
  });

  // ── Edge cases ──

  describe("edge cases", () => {
    it("handles schema with no dependencies gracefully", () => {
      const noDepsSchema: FormSchema = {
        type: "object",
        properties: {
          name: { type: "input", label: "Name" },
        },
      };

      const noDeps = createFieldDependencies(noDepsSchema);
      expect(noDeps.hasDependents("name")).toBe(false);
      expect(noDeps.resolveAll({})).toEqual({});
    });

    it("handles empty schema gracefully", () => {
      const emptySchema: FormSchema = {
        type: "object",
        properties: {},
      };

      const empty = createFieldDependencies(emptySchema);
      expect(empty.resolveAll({})).toEqual({});
    });

    it("handles options being empty (async not loaded yet)", () => {
      const asyncSchema: FormSchema = {
        type: "object",
        properties: {
          parent: { type: "select", label: "Parent", options: [] },
          child: {
            type: "select",
            label: "Child",
            options: [], // Empty — async hasn't loaded yet
            dependencies: {
              watch: "parent",
              filterOptions: { mapping: { a: ["x", "y"] } },
              disableWhenEmpty: true,
            },
          },
        },
      };

      const asyncDeps = createFieldDependencies(asyncSchema);
      const overrides = asyncDeps.resolve("child", { parent: "a" });

      // Options empty because base options are empty — filter returns []
      expect(overrides!.options).toEqual([]);
      expect(overrides!.disabled).toBe(false);
    });
  });
});
