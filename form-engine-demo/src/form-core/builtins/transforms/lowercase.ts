/**
 * Lowercase Transform — Converts a string to lowercase.
 */
import type { EventContext } from "../../types/events";

export const lowercase = async (context: EventContext): Promise<string> => {
  if (typeof context.value === "string") {
    return context.value.toLowerCase();
  }
  return context.value;
};
