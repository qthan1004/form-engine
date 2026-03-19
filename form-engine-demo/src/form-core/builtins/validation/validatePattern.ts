/**
 * Pattern Validator
 *
 * Validates a value against a custom regex pattern passed via args.
 *
 * Usage in schema:
 *   { key: "validatePattern", args: { pattern: "^[A-Z]+$", message: "Uppercase only" } }
 */

import type { EventHandler } from "../../types";
import { VALIDATION_MESSAGES } from "../constants/index";

export const validatePattern: EventHandler = (context, args) => {
  if (context.value === null || context.value === undefined || context.value === "") {
    return context.value;
  }

  const pattern: string | undefined = args?.pattern;
  if (!pattern) {
    console.warn("validatePattern: no pattern provided in args");
    return context.value;
  }

  const errorMessage: string = args?.message ?? VALIDATION_MESSAGES.pattern;
  const currentErrors = context.getError(context.path);
  const regex = new RegExp(pattern);
  const isValid = regex.test(String(context.value));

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
