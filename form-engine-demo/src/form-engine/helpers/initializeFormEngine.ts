/**
 * Form Engine Initialization Helper
 *
 * Initializes form-core (validators, transforms, commands) AND
 * registers React-specific field components.
 */

import { initializeFormCore } from "../../form-core";
import { registerComponent } from "../registry/components";

// React Field Components
import {
  InputField,
  TextareaField,
  SelectField,
  CheckboxField,
  NumberField,
  EmailField,
  TableField,
} from "../components/fields";

/**
 * Initializes the Form Engine with all built-in plugins.
 * - Calls initializeFormCore() for validators, transforms, and commands
 * - Registers React field components
 *
 * Call this once at the start of your application.
 */
export const initializeFormEngine = (): void => {
  // 1. Initialize form-core (registers all events + commands)
  initializeFormCore();

  // 2. Register React-specific Built-in Components
  registerComponent("input", InputField);
  registerComponent("text", InputField);
  registerComponent("textarea", TextareaField);
  registerComponent("select", SelectField);
  registerComponent("checkbox", CheckboxField);
  registerComponent("number", NumberField);
  registerComponent("email", EmailField);
  registerComponent("table", TableField);
};
