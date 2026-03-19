/**
 * Form Core — Built-ins Index and Initialization
 *
 * Registers all built-in event handlers (validators + transforms) and commands.
 * This file does NOT register React components — that's the adapter's job.
 */

import { registerEvent } from "../registry/events";
import { registerCommand } from "../registry/commands";

// Validators
import {
  validateRequired,
  validateEmail,
  validateMinLength,
  validateMaxLength,
  validateRange,
  validateNumber,
  validatePattern,
  validateUrl,
  validateMatch,
} from "./validation/index";

// Transforms
import {
  trim,
  lowercase,
  uppercase,
  toNumber,
  format,
  clearErrors,
} from "./transforms/index";

// Commands
import {
  clearForm,
  resetErrors,
  resetForm,
  setValue,
  setError,
  validateAll,
  submit,
  loadData,
  mergeData,
} from "./commands/index";

/**
 * Initializes the Form Core with all built-in event handlers and commands.
 * Does NOT register any UI components — that is the adapter's responsibility.
 *
 * Call this once at the start of your application.
 */
export function initializeFormCore(): void {
  // 1. Register Built-in Event Handlers (Transforms)
  registerEvent("trim", trim);
  registerEvent("lowercase", lowercase);
  registerEvent("uppercase", uppercase);
  registerEvent("toNumber", toNumber);
  registerEvent("format", format);
  registerEvent("clearErrors", clearErrors);

  // 2. Register Built-in Event Handlers (Validators)
  registerEvent("validateRequired", validateRequired);
  registerEvent("validateEmail", validateEmail);
  registerEvent("validateMinLength", validateMinLength);
  registerEvent("validateMaxLength", validateMaxLength);
  registerEvent("validateRange", validateRange);
  registerEvent("validateNumber", validateNumber);
  registerEvent("validatePattern", validatePattern);
  registerEvent("validateUrl", validateUrl);
  registerEvent("validateMatch", validateMatch);

  // 3. Register Built-in Commands
  registerCommand("clearForm", clearForm);
  registerCommand("resetErrors", resetErrors);
  registerCommand("resetForm", resetForm);
  registerCommand("setValue", setValue);
  registerCommand("setError", setError);
  registerCommand("validateAll", validateAll);
  registerCommand("submit", submit);
  registerCommand("loadData", loadData);
  registerCommand("mergeData", mergeData);
}

// Re-export built-ins for direct usage if needed
export * from "./validation/index";
export * from "./transforms/index";
export * from "./commands/index";
