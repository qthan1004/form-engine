import { describe, it, expect } from "vitest";
import { deepClone } from "../deepClone";

describe("deepClone", () => {
  it("clones a simple object", () => {
    const obj = { a: 1, b: "hello" };
    const cloned = deepClone(obj);
    expect(cloned).toEqual(obj);
    expect(cloned).not.toBe(obj);
  });

  it("clones nested objects", () => {
    const obj = { a: { b: { c: 3 } } };
    const cloned = deepClone(obj);
    expect(cloned).toEqual(obj);
    cloned.a.b.c = 999;
    expect(obj.a.b.c).toBe(3); // original unchanged
  });

  it("clones arrays", () => {
    const arr = [1, [2, 3], { a: 4 }];
    const cloned = deepClone(arr);
    expect(cloned).toEqual(arr);
    expect(cloned).not.toBe(arr);
  });

  it("handles null and primitives", () => {
    expect(deepClone(null)).toBeNull();
    expect(deepClone(42)).toBe(42);
    expect(deepClone("str")).toBe("str");
  });
});
