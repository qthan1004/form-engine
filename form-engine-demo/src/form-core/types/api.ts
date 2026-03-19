/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Form Engine API Type Definitions
 *
 * Pure type definitions — no framework dependency.
 */

import type { EventDefinition } from "./events";
import type { FieldSchema } from "./schema";

/**
 * Interface for accessing form state.
 * Abstracts away the state storage mechanism (React refs, Vue reactive, plain objects, etc.)
 */
export interface StateAccessor {
  /** Gets the current form data */
  getData: () => Record<string, any>;

  /** Gets the current form errors */
  getErrors: () => Record<string, string[]>;

  /** Gets the current form schema */
  getSchema: () => any;
}

/**
 * Interface for the complete Form Engine API.
 */
export interface FormEngineAPI {
  /** Gets a value at a specific path */
  getValue: (path: string) => any;

  /** Updates a value at a specific path */
  setValue: (path: string, value: any) => void;

  /** Gets the list of error messages at a specific path */
  getError: (path: string) => string[];

  /** Updates the list of error messages at a specific path */
  setError: (path: string, errors: string[]) => void;

  /** Gets a snapshot (clone) of the entire form data */
  getData: () => Record<string, any>;

  /** Gets a snapshot (clone) of all form errors */
  getErrors: () => Record<string, string[]>;

  /** Executes the events pipeline for a specific field */
  executeEvents: (
    events: EventDefinition[],
    path: string,
    value: any,
    field: FieldSchema,
  ) => Promise<any>;

  /** Executes a global command by key */
  executeCommand: (key: string, payload?: any) => Promise<any>;

  /** Subscribe to a core form event. Returns an unsubscribe function. */
  on: (event: string, listener: (...args: any[]) => void) => () => void;

  /** Emit a core form event to all subscribers. */
  emit: (event: string, ...args: any[]) => void;
}
