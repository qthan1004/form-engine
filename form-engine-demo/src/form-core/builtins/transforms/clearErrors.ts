/**
 * Clear Errors Transform — Clears errors for the current field path.
 */
import type { EventContext } from "../../types/events";

export const clearErrors = async (context: EventContext): Promise<void> => {
  context.setError(context.path, []);
};
