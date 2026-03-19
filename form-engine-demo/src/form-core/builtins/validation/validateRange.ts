/**
 * Range Validator
 *
 * Validates that a numeric value falls within the specified min/max range.
 */

import type { EventHandler } from "../../types";
import { VALIDATION_MESSAGES } from "../constants/index";

export const validateRange: EventHandler = (context, args) => {
  const min: number = args?.min ?? -Infinity;
  const max: number = args?.max ?? Infinity;

  if (typeof context.value !== "number") {
    return context.value;
  }

  const errorMessage: string =
    args?.message ?? VALIDATION_MESSAGES.range(min, max);
  const currentErrors = context.getError(context.path);

  if (context.value < min || context.value > max) {
    if (!currentErrors.includes(errorMessage)) {
      context.setError(context.path, [...currentErrors, errorMessage]);
    }
  } else {
    const filtered = currentErrors.filter((e) => e !== errorMessage);
    context.setError(context.path, filtered);
  }

  return context.value;
};
