/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Checks if a value is empty (null, undefined, empty string, or empty array).
 */
export const isEmpty = (value: any): boolean => {
  return (
    value === null ||
    value === undefined ||
    value === "" ||
    (Array.isArray(value) && value.length === 0)
  );
};
