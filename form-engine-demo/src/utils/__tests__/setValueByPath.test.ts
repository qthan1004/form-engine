import { describe, it, expect } from "vitest";
import { setValueByPath } from "../setValueByPath";

describe("setValueByPath", () => {
  it("sets a top-level value", () => {
    const result = setValueByPath({}, "name", "Bob");
    expect(result).toEqual({ name: "Bob" });
  });

  it("sets a nested value", () => {
    const result = setValueByPath({}, "user.profile.name", "Alice");
    expect(result).toEqual({ user: { profile: { name: "Alice" } } });
  });

  it("preserves other properties", () => {
    const obj = { a: 1, b: { c: 2, d: 3 } };
    const result = setValueByPath(obj, "b.c", 999);
    expect(result.a).toBe(1);
    expect(result.b.c).toBe(999);
    expect(result.b.d).toBe(3);
  });

  it("does not mutate the original object", () => {
    const obj = { a: 1 };
    const result = setValueByPath(obj, "a", 2);
    expect(obj.a).toBe(1);
    expect(result.a).toBe(2);
  });

  it("returns the value when path is empty", () => {
    expect(setValueByPath({}, "", 42)).toBe(42);
  });
});
