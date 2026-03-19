/* eslint-disable @typescript-eslint/no-explicit-any */
import { deepClone } from "./deepClone";

/**
 * Sets a value in a nested object using a dot-notation path.
 * Returns a new object with the value set (immutable update).
 */
export const setValueByPath = (obj: any, path: string, value: any): any => {
  if (!path) return value;

  const newObj = deepClone(obj || {});
  const keys = path.split(".");
  let current = newObj;

  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    if (
      !(key in current) ||
      typeof current[key] !== "object" ||
      current[key] === null
    ) {
      current[key] = {};
    }
    current = current[key];
  }

  current[keys[keys.length - 1]] = value;
  return newObj;
};
