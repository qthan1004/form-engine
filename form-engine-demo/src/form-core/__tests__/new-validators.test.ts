/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Tests for newly added built-in validators:
 * - validateNumber
 * - validatePattern
 * - validateUrl
 * - validateMatch
 */

import { describe, it, expect, beforeEach } from "vitest";
import { createFormEngineAPI } from "../api";
import { initializeFormCore } from "../builtins";
import { clearEventRegistry } from "../registry/events";
import { clearCommandRegistry } from "../registry/commands";
import type { StateAccessor } from "../types/api";
import type { FieldSchema } from "../types/schema";

// ── Helper ──
const createHarness = (initialData: Record<string, any> = {}) => {
  let data = { ...initialData };
  let errors: Record<string, string[]> = {};
  const accessor: StateAccessor = {
    getData: () => data,
    getErrors: () => errors,
    getSchema: () => ({ type: "object", properties: {} }),
  };
  const api = createFormEngineAPI(
    accessor,
    (d) => { data = d; },
    (e) => { errors = e; },
  );
  return { api, data: () => data, errors: () => errors };
};

// ─────────────────────────────────────────────────────────────
// validateNumber
// ─────────────────────────────────────────────────────────────

describe("validateNumber", () => {
  beforeEach(() => {
    clearEventRegistry();
    clearCommandRegistry();
    initializeFormCore();
  });

  const field: FieldSchema = { path: "age", type: "input" };

  it("accepts valid integer", async () => {
    const { api } = createHarness();
    await api.executeEvents([{ key: "validateNumber" }], "age", "25", field);
    expect(api.getError("age")).toEqual([]);
  });

  it("accepts valid decimal", async () => {
    const { api } = createHarness();
    await api.executeEvents([{ key: "validateNumber" }], "age", "3.14", field);
    expect(api.getError("age")).toEqual([]);
  });

  it("accepts negative number", async () => {
    const { api } = createHarness();
    await api.executeEvents([{ key: "validateNumber" }], "age", "-5", field);
    expect(api.getError("age")).toEqual([]);
  });

  it("rejects text input", async () => {
    const { api } = createHarness();
    await api.executeEvents([{ key: "validateNumber" }], "age", "abc", field);
    expect(api.getError("age").length).toBeGreaterThan(0);
    expect(api.getError("age")[0]).toContain("valid number");
  });

  it("rejects mixed input like '12abc'", async () => {
    const { api } = createHarness();
    await api.executeEvents([{ key: "validateNumber" }], "age", "12abc", field);
    expect(api.getError("age").length).toBeGreaterThan(0);
  });

  it("skips empty value (delegates to validateRequired)", async () => {
    const { api } = createHarness();
    await api.executeEvents([{ key: "validateNumber" }], "age", "", field);
    expect(api.getError("age")).toEqual([]);
  });

  it("skips null value", async () => {
    const { api } = createHarness();
    await api.executeEvents([{ key: "validateNumber" }], "age", null, field);
    expect(api.getError("age")).toEqual([]);
  });

  it("integer-only mode rejects decimal", async () => {
    const { api } = createHarness();
    await api.executeEvents(
      [{ key: "validateNumber", args: { integer: true } }],
      "age",
      "3.14",
      field,
    );
    expect(api.getError("age").length).toBeGreaterThan(0);
    expect(api.getError("age")[0]).toContain("whole number");
  });

  it("integer-only mode accepts integer", async () => {
    const { api } = createHarness();
    await api.executeEvents(
      [{ key: "validateNumber", args: { integer: true } }],
      "age",
      "25",
      field,
    );
    expect(api.getError("age")).toEqual([]);
  });

  it("clears error when valid value replaces invalid", async () => {
    const { api } = createHarness();
    // First: invalid
    await api.executeEvents([{ key: "validateNumber" }], "age", "abc", field);
    expect(api.getError("age").length).toBeGreaterThan(0);

    // Then: valid
    await api.executeEvents([{ key: "validateNumber" }], "age", "25", field);
    expect(api.getError("age")).toEqual([]);
  });

  it("uses custom message from args", async () => {
    const { api } = createHarness();
    await api.executeEvents(
      [{ key: "validateNumber", args: { message: "Tuổi phải là số" } }],
      "age",
      "abc",
      field,
    );
    expect(api.getError("age")).toContain("Tuổi phải là số");
  });
});

// ─────────────────────────────────────────────────────────────
// validatePattern
// ─────────────────────────────────────────────────────────────

describe("validatePattern", () => {
  beforeEach(() => {
    clearEventRegistry();
    clearCommandRegistry();
    initializeFormCore();
  });

  const field: FieldSchema = { path: "code", type: "input" };

  it("validates against custom regex pattern", async () => {
    const { api } = createHarness();
    await api.executeEvents(
      [{ key: "validatePattern", args: { pattern: "^[A-Z]{3}-\\d{3}$", message: "Format: ABC-123" } }],
      "code",
      "ABC-123",
      field,
    );
    expect(api.getError("code")).toEqual([]);
  });

  it("rejects value that doesn't match pattern", async () => {
    const { api } = createHarness();
    await api.executeEvents(
      [{ key: "validatePattern", args: { pattern: "^[A-Z]{3}-\\d{3}$", message: "Format: ABC-123" } }],
      "code",
      "abc123",
      field,
    );
    expect(api.getError("code")).toContain("Format: ABC-123");
  });

  it("skips empty value", async () => {
    const { api } = createHarness();
    await api.executeEvents(
      [{ key: "validatePattern", args: { pattern: "^\\d+$" } }],
      "code",
      "",
      field,
    );
    expect(api.getError("code")).toEqual([]);
  });

  it("phone number validation via pattern", async () => {
    const { api } = createHarness();
    await api.executeEvents(
      [{ key: "validatePattern", args: { pattern: "^0\\d{9,10}$", message: "Số điện thoại không hợp lệ" } }],
      "phone",
      "0987654321",
      { path: "phone", type: "input" },
    );
    expect(api.getError("phone")).toEqual([]);
  });

  it("phone number validation — invalid", async () => {
    const { api } = createHarness();
    await api.executeEvents(
      [{ key: "validatePattern", args: { pattern: "^0\\d{9,10}$", message: "Số điện thoại không hợp lệ" } }],
      "phone",
      "123abc",
      { path: "phone", type: "input" },
    );
    expect(api.getError("phone")).toContain("Số điện thoại không hợp lệ");
  });
});

// ─────────────────────────────────────────────────────────────
// validateUrl
// ─────────────────────────────────────────────────────────────

describe("validateUrl", () => {
  beforeEach(() => {
    clearEventRegistry();
    clearCommandRegistry();
    initializeFormCore();
  });

  const field: FieldSchema = { path: "website", type: "input" };

  it("accepts valid http URL", async () => {
    const { api } = createHarness();
    await api.executeEvents([{ key: "validateUrl" }], "website", "http://example.com", field);
    expect(api.getError("website")).toEqual([]);
  });

  it("accepts valid https URL", async () => {
    const { api } = createHarness();
    await api.executeEvents([{ key: "validateUrl" }], "website", "https://example.com/page", field);
    expect(api.getError("website")).toEqual([]);
  });

  it("rejects plain text", async () => {
    const { api } = createHarness();
    await api.executeEvents([{ key: "validateUrl" }], "website", "not a url", field);
    expect(api.getError("website").length).toBeGreaterThan(0);
    expect(api.getError("website")[0]).toContain("valid URL");
  });

  it("rejects URL without protocol", async () => {
    const { api } = createHarness();
    await api.executeEvents([{ key: "validateUrl" }], "website", "example.com", field);
    expect(api.getError("website").length).toBeGreaterThan(0);
  });

  it("skips empty value", async () => {
    const { api } = createHarness();
    await api.executeEvents([{ key: "validateUrl" }], "website", "", field);
    expect(api.getError("website")).toEqual([]);
  });
});

// ─────────────────────────────────────────────────────────────
// validateMatch
// ─────────────────────────────────────────────────────────────

describe("validateMatch", () => {
  beforeEach(() => {
    clearEventRegistry();
    clearCommandRegistry();
    initializeFormCore();
  });

  it("passes when values match", async () => {
    const { api } = createHarness({ password: "secret123" });
    await api.executeEvents(
      [{ key: "validateMatch", args: { matchField: "password" } }],
      "confirmPassword",
      "secret123",
      { path: "confirmPassword", type: "input" },
    );
    expect(api.getError("confirmPassword")).toEqual([]);
  });

  it("fails when values don't match", async () => {
    const { api } = createHarness({ password: "secret123" });
    await api.executeEvents(
      [{ key: "validateMatch", args: { matchField: "password" } }],
      "confirmPassword",
      "wrong",
      { path: "confirmPassword", type: "input" },
    );
    expect(api.getError("confirmPassword").length).toBeGreaterThan(0);
  });

  it("uses custom error message", async () => {
    const { api } = createHarness({ password: "secret123" });
    await api.executeEvents(
      [{ key: "validateMatch", args: { matchField: "password", message: "Mật khẩu không khớp" } }],
      "confirmPassword",
      "wrong",
      { path: "confirmPassword", type: "input" },
    );
    expect(api.getError("confirmPassword")).toContain("Mật khẩu không khớp");
  });

  it("clears error when corrected", async () => {
    const { api } = createHarness({ email: "test@test.com" });
    // First: wrong
    await api.executeEvents(
      [{ key: "validateMatch", args: { matchField: "email" } }],
      "confirmEmail",
      "wrong@test.com",
      { path: "confirmEmail", type: "input" },
    );
    expect(api.getError("confirmEmail").length).toBeGreaterThan(0);

    // Then: correct
    await api.executeEvents(
      [{ key: "validateMatch", args: { matchField: "email" } }],
      "confirmEmail",
      "test@test.com",
      { path: "confirmEmail", type: "input" },
    );
    expect(api.getError("confirmEmail")).toEqual([]);
  });

  it("skips empty value", async () => {
    const { api } = createHarness({ password: "secret" });
    await api.executeEvents(
      [{ key: "validateMatch", args: { matchField: "password" } }],
      "confirmPassword",
      "",
      { path: "confirmPassword", type: "input" },
    );
    expect(api.getError("confirmPassword")).toEqual([]);
  });
});
