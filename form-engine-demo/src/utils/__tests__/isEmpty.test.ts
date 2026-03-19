import { describe, it, expect } from "vitest";
import { isEmpty } from "../isEmpty";

describe("isEmpty", () => {
  it("returns true for null", () => expect(isEmpty(null)).toBe(true));
  it("returns true for undefined", () => expect(isEmpty(undefined)).toBe(true));
  it("returns true for empty string", () => expect(isEmpty("")).toBe(true));
  it("returns true for empty array", () => expect(isEmpty([])).toBe(true));
  it("returns false for non-empty string", () => expect(isEmpty("abc")).toBe(false));
  it("returns false for number 0", () => expect(isEmpty(0)).toBe(false));
  it("returns false for non-empty array", () => expect(isEmpty([1])).toBe(false));
  it("returns false for object", () => expect(isEmpty({})).toBe(false));
});
