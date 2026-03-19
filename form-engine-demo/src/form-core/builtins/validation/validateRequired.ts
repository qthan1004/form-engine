/**
 * Required Validator
 *
 * Checks if a value is not empty.
 */

import type { EventContext } from "../../types/events";
import { isEmpty } from "../../../utils";
import { VALIDATION_MESSAGES } from "../constants/validationMessages";

/**
 * Validator that checks if a value is provided and is not empty.
 */
export const validateRequired = async (
  context: EventContext,
  args?: { message?: string },
): Promise<void> => {
  if (isEmpty(context.value)) {
    const message = args?.message || VALIDATION_MESSAGES.required;

    // Add error to the path
    const currentErrors = context.getError(context.path);
    if (!currentErrors.includes(message)) {
      context.setError(context.path, [...currentErrors, message]);
    }
  } else {
    // If the value is not empty, remove the required error if it exists
    const errorMessage = args?.message ?? VALIDATION_MESSAGES.required;
    const currentErrors = context.getError(context.path);
    const filtered = currentErrors.filter((e) => e !== errorMessage);
    context.setError(context.path, filtered);
  }
};
