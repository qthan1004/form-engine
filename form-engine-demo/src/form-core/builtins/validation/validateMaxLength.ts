/**
 * Maximum Length Validator
 *
 * Checks if a string or array does not exceed a maximum length limit.
 */

import type { EventContext } from "../../types/events";
import { isEmpty } from "../../../utils";
import { VALIDATION_MESSAGES } from "../constants/validationMessages";

/**
 * Validator that ensures the value does not have more than a specified number of characters or items.
 */
export const validateMaxLength = async (
  context: EventContext,
  args: { max: number; message?: string },
): Promise<void> => {
  if (isEmpty(context.value)) return;

  const valueStr = String(context.value);
  if (valueStr.length > args.max) {
    const message = args.message || VALIDATION_MESSAGES.maxLength(args.max);

    const currentErrors = context.getError(context.path);
    if (!currentErrors.includes(message)) {
      context.setError(context.path, [...currentErrors, message]);
    }
  }
};
