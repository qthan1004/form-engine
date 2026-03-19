/**
 * Components Registry
 *
 * Manages registration and retrieval of form field components.
 * Allows extending the form engine with custom field types.
 */

import type { FieldComponent } from "../types/components";

/**
 * Internal registry of field components.
 * Key: component type string (e.g., 'input', 'select')
 * Value: React component
 */
const componentRegistry: Record<string, FieldComponent> = {};

/**
 * Registers a new field component.
 *
 * @param type - The unique identifier for this field type
 * @param component - The React component to render for this type
 *
 * @example
 * registerComponent('custom-date', MyDatePicker);
 */
export const registerComponent = (
  type: string,
  component: FieldComponent,
): void => {
  if (componentRegistry[type]) {
    console.warn(
      `Component type "${type}" is already registered. Overwriting.`,
    );
  }
  componentRegistry[type] = component;
};

/**
 * Retrieves a registered field component by type.
 *
 * @param type - The field type identifier
 * @returns The React component or undefined if not found
 */
export const getComponent = (type: string): FieldComponent | undefined => {
  return componentRegistry[type];
};

/**
 * Checks if a component type is registered.
 *
 * @param type - The field type identifier
 * @returns True if registered
 */
export const hasComponent = (type: string): boolean => {
  return !!componentRegistry[type];
};

/**
 * Unregisters a field component.
 *
 * @param type - The field type identifier
 */
export const unregisterComponent = (type: string): void => {
  delete componentRegistry[type];
};

/**
 * Returns a list of all registered component types.
 *
 * @returns Array of type strings
 */
export const getRegisteredComponentTypes = (): string[] => {
  return Object.keys(componentRegistry);
};

/**
 * Clears all registered components.
 * Primarily used for testing or registry reset.
 */
export const clearComponentRegistry = (): void => {
  Object.keys(componentRegistry).forEach((key) => {
    delete componentRegistry[key];
  });
};
