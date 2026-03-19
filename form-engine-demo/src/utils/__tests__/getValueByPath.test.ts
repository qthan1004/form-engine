import { describe, it, expect } from "vitest";
import { getValueByPath } from "../getValueByPath";

describe("getValueByPath", () => {
  const obj = { user: { profile: { name: "Alice", age: 30 } }, items: [1, 2] };

  it("gets a top-level value", () => {
    expect(getValueByPath(obj, "items")).toEqual([1, 2]);
  });

  it("gets a nested value", () => {
    expect(getValueByPath(obj, "user.profile.name")).toBe("Alice");
  });

  it("returns undefined for missing paths", () => {
    expect(getValueByPath(obj, "user.missing")).toBeUndefined();
  });

  it("returns default value for missing paths", () => {
    expect(getValueByPath(obj, "user.missing", "fallback")).toBe("fallback");
  });

  it("returns the object itself when path is empty", () => {
    expect(getValueByPath(obj, "")).toBe(obj);
  });

  it("handles null/undefined values in the chain", () => {
    const partial = { a: null };
    expect(getValueByPath(partial, "a.b")).toBeUndefined();
  });
});
