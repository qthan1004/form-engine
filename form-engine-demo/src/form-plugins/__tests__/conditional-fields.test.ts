/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Unit Tests — ConditionalFields Plugin
 */

import { describe, it, expect } from "vitest";
import {
  evaluateRule,
  createConditionalFields,
} from "../conditional-fields";
import type { FormSchema } from "../../form-core";

// ── evaluateRule ─────────────────────────────────────────────

describe("evaluateRule", () => {
  const data = { type: "company", status: "active", name: "Acme", tags: ["a", "b"], empty: "" };

  it("eq: matches equal value", () => {
    expect(evaluateRule({ field: "type", eq: "company" }, data)).toBe(true);
  });

  it("eq: does not match different value", () => {
    expect(evaluateRule({ field: "type", eq: "personal" }, data)).toBe(false);
  });

  it("neq: matches different value", () => {
    expect(evaluateRule({ field: "type", neq: "personal" }, data)).toBe(true);
  });

  it("neq: does not match equal value", () => {
    expect(evaluateRule({ field: "type", neq: "company" }, data)).toBe(false);
  });

  it("in: matches value in array", () => {
    expect(evaluateRule({ field: "type", in: ["company", "partner"] }, data)).toBe(true);
  });

  it("in: does not match value not in array", () => {
    expect(evaluateRule({ field: "type", in: ["personal"] }, data)).toBe(false);
  });

  it("notIn: matches value not in array", () => {
    expect(evaluateRule({ field: "type", notIn: ["personal"] }, data)).toBe(true);
  });

  it("notIn: does not match value in array", () => {
    expect(evaluateRule({ field: "type", notIn: ["company", "partner"] }, data)).toBe(false);
  });

  it("empty: true when value is empty string", () => {
    expect(evaluateRule({ field: "empty", empty: true }, data)).toBe(true);
  });

  it("empty: false when value is not empty", () => {
    expect(evaluateRule({ field: "name", empty: true }, data)).toBe(false);
  });

  it("notEmpty: true when value is not empty", () => {
    expect(evaluateRule({ field: "name", notEmpty: true }, data)).toBe(true);
  });

  it("notEmpty: false when value is empty", () => {
    expect(evaluateRule({ field: "empty", notEmpty: true }, data)).toBe(false);
  });

  it("handles missing field path gracefully", () => {
    expect(evaluateRule({ field: "nonexistent", eq: "x" }, data)).toBe(false);
  });
});

// ── createConditionalFields ──────────────────────────────────

const makeSchema = (): FormSchema => ({
  type: "object",
  properties: {
    employmentType: { type: "select" },
    companyName: {
      type: "input",
      conditions: {
        visible: { field: "employmentType", eq: "employed" },
      },
    },
    taxId: {
      type: "input",
      conditions: {
        hidden: { field: "employmentType", eq: "student" },
      },
    },
    govId: {
      type: "input",
      conditions: {
        disabled: { field: "employmentType", in: ["student", "unemployed"] },
      },
    },
    income: {
      type: "input",
      required: true,
      conditions: {
        required: { field: "employmentType", eq: "employed" },
      },
    },
  },
});

describe("createConditionalFields", () => {
  it("isHidden returns false when conditions are satisfied (visible)", () => {
    const plugin = createConditionalFields(makeSchema());
    expect(plugin.isHidden("companyName", { employmentType: "employed" })).toBe(false);
  });

  it("isHidden returns true when visible condition is not met", () => {
    const plugin = createConditionalFields(makeSchema());
    expect(plugin.isHidden("companyName", { employmentType: "student" })).toBe(true);
  });

  it("isHidden returns true when hidden condition is met", () => {
    const plugin = createConditionalFields(makeSchema());
    expect(plugin.isHidden("taxId", { employmentType: "student" })).toBe(true);
  });

  it("isHidden returns false when hidden condition is not met", () => {
    const plugin = createConditionalFields(makeSchema());
    expect(plugin.isHidden("taxId", { employmentType: "employed" })).toBe(false);
  });

  it("isDisabled returns true when disabled condition is met", () => {
    const plugin = createConditionalFields(makeSchema());
    expect(plugin.isDisabled("govId", { employmentType: "student" })).toBe(true);
  });

  it("isDisabled returns false when disabled condition not met", () => {
    const plugin = createConditionalFields(makeSchema());
    expect(plugin.isDisabled("govId", { employmentType: "employed" })).toBe(false);
  });

  it("isRequired returns true when required condition is met (on top of static required)", () => {
    const plugin = createConditionalFields(makeSchema());
    expect(plugin.isRequired("income", { employmentType: "employed" })).toBe(true);
  });

  it("isRequired returns true from static required even if condition not met", () => {
    const plugin = createConditionalFields(makeSchema());
    // static required=true on income, condition is 'employed'
    // even if employment is student, it's still statically required
    expect(plugin.isRequired("income", { employmentType: "student" })).toBe(true);
  });

  it("evaluate returns full map of all fields", () => {
    const plugin = createConditionalFields(makeSchema());
    const map = plugin.evaluate({ employmentType: "employed" });

    expect(map["companyName"]).toEqual({ hidden: false, disabled: false, required: false });
    expect(map["taxId"]).toEqual({ hidden: false, disabled: false, required: false });
    expect(map["govId"]).toEqual({ hidden: false, disabled: false, required: false });
  });

  it("evaluate marks companyName as hidden when employment != employed", () => {
    const plugin = createConditionalFields(makeSchema());
    const map = plugin.evaluate({ employmentType: "student" });

    expect(map["companyName"].hidden).toBe(true);
    expect(map["taxId"].hidden).toBe(true);
    expect(map["govId"].disabled).toBe(true);
  });

  it("isHidden returns false for field with no conditions", () => {
    const plugin = createConditionalFields(makeSchema());
    expect(plugin.isHidden("employmentType", {})).toBe(false);
  });
});
