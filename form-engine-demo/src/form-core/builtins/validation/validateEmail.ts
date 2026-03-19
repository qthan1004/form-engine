/**
 * Email Validator
 *
 * Checks if a value is a valid email format.
 */

import type { EventHandler } from "../../types";
import { VALIDATION_MESSAGES, VALIDATION_PATTERNS } from "../constants/index";

export const validateEmail: EventHandler = (context, args) => {
  if (!context.value) {
    return context.value;
  }

  const errorMessage: string = args?.message ?? VALIDATION_MESSAGES.email;
  const currentErrors = context.getError(context.path);
  const isValid = VALIDATION_PATTERNS.email.test(context.value);

  if (!isValid) {
    if (!currentErrors.includes(errorMessage)) {
      context.setError(context.path, [...currentErrors, errorMessage]);
    }
  } else {
    const filtered = currentErrors.filter((e) => e !== errorMessage);
    context.setError(context.path, filtered);
  }

  return context.value;
};
