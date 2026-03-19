/**
 * Confirm Match Validator
 *
 * Validates that a value matches another field's value.
 * Generic version of "confirm password" — works for any field pair.
 *
 * Usage in schema:
 *   { key: "validateMatch", args: { matchField: "password", message: "Passwords do not match" } }
 *   { key: "validateMatch", args: { matchField: "email" } }  // uses default message
 */

import type { EventHandler } from "../../types";
import { VALIDATION_MESSAGES } from "../constants/index";

export const validateMatch: EventHandler = (context, args) => {
  if (context.value === null || context.value === undefined || context.value === "") {
    return context.value;
  }

  const matchField: string | undefined = args?.matchField;
  if (!matchField) {
    console.warn("validateMatch: no matchField provided in args");
    return context.value;
  }

  const matchValue = context.getValue(matchField);
  const errorMessage: string =
    args?.message ?? VALIDATION_MESSAGES.match(matchField);
  const currentErrors = context.getError(context.path);

  if (context.value !== matchValue) {
    if (!currentErrors.includes(errorMessage)) {
      context.setError(context.path, [...currentErrors, errorMessage]);
    }
  } else {
    const filtered = currentErrors.filter((e) => e !== errorMessage);
    context.setError(context.path, filtered);
  }

  return context.value;
};
