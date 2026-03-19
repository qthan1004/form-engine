/**
 * trim — Removes whitespace from both ends of a string.
 */
import type { EventContext } from "../../types/events";

export const trim = async (context: EventContext): Promise<string> => {
  if (typeof context.value === "string") {
    return context.value.trim();
  }
  return context.value;
};
