/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Gets a value from a nested object using a dot-notation path.
 * Example: getValueByPath({ a: { b: 1 } }, 'a.b') => 1
 */
export const getValueByPath = (
  obj: any,
  path: string,
  defaultValue: any = undefined,
): any => {
  if (!path) return obj;
  const keys = path.split(".");
  let result = obj;

  for (const key of keys) {
    if (result && typeof result === "object" && key in result) {
      result = result[key];
    } else {
      return defaultValue;
    }
  }

  return result !== undefined ? result : defaultValue;
};
