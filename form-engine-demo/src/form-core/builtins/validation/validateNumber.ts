/**
 * Number Validator
 *
 * Checks if a value is a valid number.
 * Works with both string inputs (from text fields) and actual numbers.
 *
 * Usage in schema:
 *   { key: "validateNumber" }
 *   { key: "validateNumber", args: { integer: true } }  // integers only
 */

import type { EventHandler } from "../../types";
import { VALIDATION_MESSAGES, VALIDATION_PATTERNS } from "../constants/index";

export const validateNumber: EventHandler = (context, args) => {
  if (context.value === null || context.value === undefined || context.value === "") {
    return context.value; // let validateRequired handle empty
  }

  const integerOnly: boolean = args?.integer === true;
  const errorMessage: string =
    args?.message ??
    (integerOnly
      ? VALIDATION_MESSAGES.integerOnly
      : VALIDATION_MESSAGES.number);

  const currentErrors = context.getError(context.path);
  const valueStr = String(context.value);

  let isValid: boolean;
  if (integerOnly) {
    isValid = /^-?\d+$/.test(valueStr);
  } else {
    isValid = VALIDATION_PATTERNS.number.test(valueStr);
  }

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
