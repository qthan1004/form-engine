/**
 * Unit tests for validateFormSchema + validateLayoutSchema
 */

import { describe, it, expect } from "vitest";
import {
  validateFormSchema,
  validateLayoutSchema,
} from "../validation/validateFormSchema";

// ── Helper: create a minimal valid schema ──

const validSchema = () => ({
  type: "object" as const,
  properties: {
    username: { type: "input", label: "Username" },
    email: { type: "email", label: "Email" },
  },
});

const validLayout = () => ({
  type: "row" as const,
  elements: [
    { type: "field" as const, field: "username" },
    { type: "field" as const, field: "email" },
  ],
});

// ── validateFormSchema ─────────────────────────────────────────

describe("validateFormSchema", () => {
  it("should return valid for a correct schema", () => {
    const result = validateFormSchema(validSchema());
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("should error when schema is null", () => {
    const result = validateFormSchema(null);
    expect(result.valid).toBe(false);
    expect(result.errors[0].code).toBe("INVALID_SCHEMA");
  });

  it("should error when schema is undefined", () => {
    const result = validateFormSchema(undefined);
    expect(result.valid).toBe(false);
    expect(result.errors[0].code).toBe("INVALID_SCHEMA");
  });

  it("should error when root type is not object", () => {
    const result = validateFormSchema({ type: "input" });
    expect(result.valid).toBe(false);
    expect(result.errors[0].code).toBe("INVALID_ROOT_TYPE");
  });

  it("should error when properties is missing", () => {
    const result = validateFormSchema({ type: "object" });
    expect(result.valid).toBe(false);
    expect(result.errors[0].code).toBe("MISSING_PROPERTIES");
  });

  it("should error when field.events is not an array", () => {
    const schema = validSchema();
    (schema.properties as any).username.events = "not-array";
    const result = validateFormSchema(schema);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.code === "INVALID_FIELD_EVENTS")).toBe(true);
  });

  it("should error when field.options is not an array", () => {
    const schema = validSchema();
    (schema.properties as any).username.options = { bad: true };
    const result = validateFormSchema(schema);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.code === "INVALID_FIELD_OPTIONS")).toBe(true);
  });

  it("should error when field.conditions is not an object", () => {
    const schema = validSchema();
    (schema.properties as any).username.conditions = "bad";
    const result = validateFormSchema(schema);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.code === "INVALID_FIELD_CONDITIONS")).toBe(true);
  });

  it("should validate nested object nodes", () => {
    const schema = {
      type: "object",
      properties: {
        bank: {
          type: "object",
          properties: {
            name: { type: "input" },
          },
        },
      },
    };
    const result = validateFormSchema(schema);
    expect(result.valid).toBe(true);
  });

  it("should error when nested node has invalid type", () => {
    const schema = {
      type: "object",
      properties: {
        bank: {
          type: "object",
          properties: {
            broken: { type: 123 }, // invalid type
          },
        },
      },
    };
    const result = validateFormSchema(schema);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.code === "MISSING_NODE_TYPE")).toBe(true);
  });

  it("should warn when condition references a missing field", () => {
    const schema = {
      type: "object",
      properties: {
        username: {
          type: "input",
          conditions: { visible: { field: "nonExist", eq: "yes" } },
        },
      },
    };
    const result = validateFormSchema(schema);
    expect(result.warnings.some((e) => e.code === "CONDITION_REF_MISSING")).toBe(true);
  });

  it("should NOT error for fields defined but not in layout", () => {
    const schema = {
      type: "object",
      properties: {
        visible: { type: "input" },
        hidden: { type: "input" }, // not in any layout
      },
    };
    const result = validateFormSchema(schema);
    expect(result.valid).toBe(true);
  });
});

// ── validateLayoutSchema ───────────────────────────────────────

describe("validateLayoutSchema", () => {
  it("should return valid for correct layout + schema", () => {
    const result = validateLayoutSchema(validLayout(), validSchema());
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("should error when layout is null", () => {
    const result = validateLayoutSchema(null, validSchema());
    expect(result.valid).toBe(false);
    expect(result.errors[0].code).toBe("INVALID_LAYOUT");
  });

  it("should error when layout has no type", () => {
    const result = validateLayoutSchema({}, validSchema());
    expect(result.valid).toBe(false);
    expect(result.errors[0].code).toBe("MISSING_LAYOUT_TYPE");
  });

  it("should error when field node is missing field prop", () => {
    const layout = { type: "row", elements: [{ type: "field" }] };
    const result = validateLayoutSchema(layout, validSchema());
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.code === "MISSING_FIELD_PROP")).toBe(true);
  });

  it("should error when elements is not an array", () => {
    const layout = { type: "row", elements: "bad" };
    const result = validateLayoutSchema(layout, validSchema());
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.code === "INVALID_ELEMENTS")).toBe(true);
  });

  it("should soft-error when layout refs a field not in schema", () => {
    const layout = {
      type: "row",
      elements: [{ type: "field", field: "nonExistent" }],
    };
    const result = validateLayoutSchema(layout, validSchema());
    expect(result.valid).toBe(true); // NOT blocking
    expect(result.softErrors.some((e) => e.code === "ORPHAN_FIELD_REF")).toBe(true);
  });

  it("should soft-error for unknown layout type", () => {
    const layout = { type: "grid", elements: [] };
    const result = validateLayoutSchema(layout, validSchema());
    expect(result.valid).toBe(true); // soft error, not blocking
    expect(result.softErrors.some((e) => e.code === "UNKNOWN_LAYOUT_TYPE")).toBe(true);
  });

  it("should warn when a field appears more than once in layout", () => {
    const layout = {
      type: "row",
      elements: [
        { type: "field", field: "username" },
        { type: "field", field: "username" },
      ],
    };
    const result = validateLayoutSchema(layout, validSchema());
    expect(result.warnings.some((e) => e.code === "DUPLICATE_FIELD_REF")).toBe(true);
  });

  it("should warn when field node has elements", () => {
    const layout = {
      type: "row",
      elements: [
        { type: "field", field: "username", elements: [{ type: "field", field: "email" }] },
      ],
    };
    const result = validateLayoutSchema(layout, validSchema());
    expect(result.warnings.some((e) => e.code === "FIELD_NODE_HAS_ELEMENTS")).toBe(true);
  });

  it("should warn when layout nesting exceeds MAX_DEPTH", () => {
    let node: any = { type: "field", field: "username" };
    for (let i = 0; i < 12; i++) {
      node = { type: "row", elements: [node] };
    }
    const result = validateLayoutSchema(node, validSchema());
    expect(result.warnings.some((e) => e.code === "DEEP_NESTING")).toBe(true);
  });

  it("should validate nested field refs with dot paths", () => {
    const schema = {
      type: "object",
      properties: {
        bank: {
          type: "object",
          properties: {
            name: { type: "input" },
          },
        },
      },
    };
    const layout = {
      type: "row",
      elements: [{ type: "field", field: "bank.name" }],
    };
    const result = validateLayoutSchema(layout, schema);
    expect(result.valid).toBe(true);
    expect(result.softErrors).toHaveLength(0);
  });
});
