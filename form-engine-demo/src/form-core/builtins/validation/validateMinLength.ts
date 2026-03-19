/**
 * Minimum Length Validator
 *
 * Checks if a string or array meets a minimum length requirement.
 */

import type { EventHandler } from "../../types";
import { VALIDATION_MESSAGES } from "../constants/index";

export const validateMinLength: EventHandler = (context, args) => {
  const minLength: number = args?.minLength ?? 0;

  if (!context.value || typeof context.value !== "string") {
    return context.value;
  }

  const errorMessage: string =
    args?.message ?? VALIDATION_MESSAGES.minLength(minLength);
  const currentErrors = context.getError(context.path);

  if (context.value.length < minLength) {
    if (!currentErrors.includes(errorMessage)) {
      context.setError(context.path, [...currentErrors, errorMessage]);
    }
  } else {
    const filtered = currentErrors.filter((e) => e !== errorMessage);
    context.setError(context.path, filtered);
  }

  return context.value;
};
