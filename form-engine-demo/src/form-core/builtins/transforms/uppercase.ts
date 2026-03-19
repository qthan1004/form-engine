/**
 * Uppercase Transform — Converts a string to uppercase.
 */
import type { EventContext } from "../../types/events";

export const uppercase = async (context: EventContext): Promise<string> => {
  if (typeof context.value === "string") {
    return context.value.toUpperCase();
  }
  return context.value;
};
