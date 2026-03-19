/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Unit Tests — form-core/api.ts (createFormEngineAPI + StateAccessor)
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { createFormEngineAPI } from "../api";
import { initializeFormCore } from "../builtins";
import { clearEventRegistry } from "../registry/events";
import { clearCommandRegistry } from "../registry/commands";
import type { StateAccessor, FormEngineAPI } from "../types/api";

// ────────────────────────────────────────────────────────────
// Setup
// ────────────────────────────────────────────────────────────
let data: Record<string, any>;
let errors: Record<string, string[]>;
let schema: any;
let api: FormEngineAPI;

function setupAPI() {
  const accessor: StateAccessor = {
    getData: () => data,
    getErrors: () => errors,
    getSchema: () => schema,
  };
  api = createFormEngineAPI(
    accessor,
    (d) => { data = d; },
    (e) => { errors = e; },
  );
}

// ────────────────────────────────────────────────────────────
// Tests
// ────────────────────────────────────────────────────────────
describe("createFormEngineAPI", () => {
  beforeEach(() => {
    clearEventRegistry();
    clearCommandRegistry();
    initializeFormCore();
    data = {};
    errors = {};
    schema = { type: "object", properties: {} };
    setupAPI();
  });

  // ── getValue / setValue ──
  describe("getValue / setValue", () => {
    it("gets undefined for unset path", () => {
      expect(api.getValue("name")).toBeUndefined();
    });

    it("sets and gets a top-level value", () => {
      api.setValue("name", "Alice");
      expect(api.getValue("name")).toBe("Alice");
    });

    it("sets and gets a nested value", () => {
      api.setValue("user.profile.name", "Bob");
      expect(api.getValue("user.profile.name")).toBe("Bob");
    });
  });

  // ── getError / setError ──
  describe("getError / setError", () => {
    it("returns empty array for field with no errors", () => {
      expect(api.getError("name")).toEqual([]);
    });

    it("sets and gets errors", () => {
      api.setError("name", ["Required"]);
      expect(api.getError("name")).toEqual(["Required"]);
    });

    it("can clear errors by setting empty array", () => {
      api.setError("email", ["Invalid"]);
      api.setError("email", []);
      expect(api.getError("email")).toEqual([]);
    });
  });

  // ── getData / getErrors ──
  describe("getData / getErrors snapshots", () => {
    it("getData returns a clone", () => {
      api.setValue("x", 1);
      const snapshot = api.getData();
      snapshot.x = 999;
      expect(api.getValue("x")).toBe(1); // not mutated
    });

    it("getErrors returns a clone", () => {
      api.setError("y", ["err"]);
      const snapshot = api.getErrors();
      snapshot.y = [];
      expect(api.getError("y")).toEqual(["err"]); // not mutated
    });
  });

  // ── executeEvents ──
  describe("executeEvents", () => {
    it("runs trim event and returns trimmed value", async () => {
      const field = { path: "name", type: "input" };
      const result = await api.executeEvents(
        [{ key: "trim" }],
        "name",
        "  hello  ",
        field,
      );
      expect(result).toBe("hello");
    });

    it("runs lowercase event", async () => {
      const field = { path: "name", type: "input" };
      const result = await api.executeEvents(
        [{ key: "lowercase" }],
        "name",
        "HELLO",
        field,
      );
      expect(result).toBe("hello");
    });

    it("chains multiple events sequentially", async () => {
      const field = { path: "name", type: "input" };
      const result = await api.executeEvents(
        [{ key: "trim" }, { key: "lowercase" }],
        "name",
        "  HELLO  ",
        field,
      );
      expect(result).toBe("hello");
    });

    it("runs validateRequired and sets errors", async () => {
      const field = { path: "name", type: "input" };
      await api.executeEvents(
        [{ key: "validateRequired" }],
        "name",
        "",
        field,
      );
      expect(api.getError("name")).toContain("This field is required");
    });

    it("uses custom validation message from field schema", async () => {
      const field = {
        path: "name",
        type: "input",
        validationMessages: { validateRequired: "Bắt buộc nhập" },
      };
      await api.executeEvents(
        [{ key: "validateRequired" }],
        "name",
        "",
        field,
      );
      expect(api.getError("name")).toContain("Bắt buộc nhập");
    });

    it("warns for unregistered events", async () => {
      const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
      const field = { path: "x", type: "input" };
      await api.executeEvents(
        [{ key: "nonExistentEvent" }],
        "x",
        "val",
        field,
      );
      expect(spy).toHaveBeenCalled();
      spy.mockRestore();
    });
  });

  // ── executeCommand ──
  describe("executeCommand", () => {
    it("executes loadData command", async () => {
      await api.executeCommand("loadData", { name: "Charlie", age: 28 });
      expect(api.getValue("name")).toBe("Charlie");
      expect(api.getValue("age")).toBe(28);
    });

    it("executes clearForm command", async () => {
      api.setValue("name", "Alice");
      api.setError("name", ["error"]);
      await api.executeCommand("clearForm");
      expect(api.getData()).toEqual({});
      expect(api.getErrors()).toEqual({});
    });

    it("executes resetForm with initialData", async () => {
      api.setValue("name", "dirty");
      await api.executeCommand("resetForm", {
        initialData: { name: "clean" },
      });
      expect(api.getValue("name")).toBe("clean");
    });

    it("executes mergeData command", async () => {
      api.setValue("name", "Alice");
      await api.executeCommand("mergeData", { age: 30 });
      expect(api.getValue("name")).toBe("Alice");
      expect(api.getValue("age")).toBe(30);
    });

    it("warns for unregistered commands", async () => {
      const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
      await api.executeCommand("nonExistentCommand");
      expect(spy).toHaveBeenCalled();
      spy.mockRestore();
    });
  });

  // ── StateAccessor Pattern ──
  describe("StateAccessor pattern", () => {
    it("always reads latest state through accessor", () => {
      // Set initial value
      api.setValue("count", 1);
      expect(api.getValue("count")).toBe(1);

      // Externally mutate state (simulating React re-render updating the ref)
      data = { count: 42 };
      expect(api.getValue("count")).toBe(42);
    });

    it("accessor-based API works with different state containers", () => {
      // Create a completely different state container
      let myData: Record<string, any> = { x: 10 };
      let myErrors: Record<string, string[]> = {};

      const customAccessor: StateAccessor = {
        getData: () => myData,
        getErrors: () => myErrors,
        getSchema: () => ({ type: "object", properties: {} }),
      };

      const customApi = createFormEngineAPI(
        customAccessor,
        (d) => { myData = d; },
        (e) => { myErrors = e; },
      );

      expect(customApi.getValue("x")).toBe(10);
      customApi.setValue("x", 20);
      expect(customApi.getValue("x")).toBe(20);
    });
  });
});
