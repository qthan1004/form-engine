/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Event Type Definitions
 *
 * Pure type definitions for the event pipeline — no framework dependency.
 */

/**
 * Trigger types for events.
 * - change: Triggers when value changes
 * - blur: Triggers when field loses focus
 * - submit: Triggers during form submission
 * - always: Triggers on every change/blur/submit
 */
export type EventTrigger = "change" | "blur" | "submit" | "always";

/**
 * Context passed to each event handler.
 */
export interface EventContext {
  /** The current value of the field being processed */
  value: any;

  /** Snapshot of the entire form data */
  data: Record<string, any>;

  /** Snapshot of all form errors */
  errors: Record<string, string[]>;

  /** Path of the field being processed */
  path: string;

  /** Function to update a value at a specific path */
  setValue: (path: string, value: any) => void;

  /** Function to update errors at a specific path */
  setError: (path: string, errors: string[]) => void;

  /** Function to get a value at a specific path */
  getValue: (path: string) => any;

  /** Function to get errors at a specific path */
  getError: (path: string) => string[];

  /** Function to execute a global command */
  executeCommand: (key: string, payload?: any) => Promise<any>;
}

/**
 * Function type for an event handler.
 * Can return a new value to continue the pipeline, or undefined.
 */
export type EventHandler = (
  context: EventContext,
  args?: any,
) => any | Promise<any>;

/**
 * Event registry entry.
 */
export interface EventRegistryEntry {
  key: string;
  handler: EventHandler;
}

/**
 * Event definition in schema.
 */
export interface EventDefinition {
  /** The key of the registered event handler */
  key: string;

  /** Optional arguments passed to the handler */
  args?: any;

  /** When the event should be triggered */
  trigger?: EventTrigger;
}
