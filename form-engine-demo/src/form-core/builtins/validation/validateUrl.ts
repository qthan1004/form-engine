/**
 * URL Validator
 *
 * Checks if a value is a valid URL format.
 *
 * Usage in schema:
 *   { key: "validateUrl" }
 */

import type { EventHandler } from "../../types";
import { VALIDATION_MESSAGES, VALIDATION_PATTERNS } from "../constants/index";

export const validateUrl: EventHandler = (context, args) => {
  if (context.value === null || context.value === undefined || context.value === "") {
    return context.value;
  }

  const errorMessage: string = args?.message ?? VALIDATION_MESSAGES.url;
  const currentErrors = context.getError(context.path);
  const isValid = VALIDATION_PATTERNS.url.test(String(context.value));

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
