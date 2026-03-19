/**
 * toNumber — Converts string values to numbers.
 */
import type { EventHandler } from "../../types/events";

export const toNumber: EventHandler = (context) => {
  if (typeof context.value === "number") return context.value;
  if (!context.value) return context.value;

  const parsed = parseFloat(context.value);
  return isNaN(parsed) ? context.value : parsed;
};
