/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Command Type Definitions
 *
 * Pure type definitions for the command system — no framework dependency.
 */

import type { EventDefinition } from "./events";
import type { FieldSchema, FormSchema } from "./schema";

/**
 * Context passed to each command handler.
 */
export interface CommandContext {
  /** Snapshot of the entire form data */
  data: Record<string, any>;

  /** Snapshot of all form errors */
  errors: Record<string, string[]>;

  /** Current form schema (SchemaNode tree) */
  schema: FormSchema;

  /** Updates a value at a specific path */
  setValue: (path: string, value: any) => void;

  /** Updates errors at a specific path */
  setError: (path: string, errors: string[]) => void;

  /** Gets a value at a specific path */
  getValue: (path: string) => any;

  /** Gets errors at a specific path */
  getError: (path: string) => string[];

  /** Updates the entire form data object */
  setData: (data: Record<string, any>) => void;

  /** Updates the entire form errors object */
  setErrors: (errors: Record<string, string[]>) => void;

  /** Executes the events pipeline for a specific field */
  executeEvents: (
    events: EventDefinition[],
    path: string,
    value: any,
    field: FieldSchema,
  ) => Promise<any>;

  /** Executes another command by key */
  executeCommand: (key: string, payload?: any) => Promise<any>;
}

/**
 * Function type for a command handler.
 */
export type CommandHandler = (
  context: CommandContext,
  payload?: any,
) => void | Promise<any>;

/**
 * Command registry entry.
 */
export interface CommandRegistryEntry {
  key: string;
  handler: CommandHandler;
}

/**
 * Command definition in schema.
 */
export interface CommandDefinition {
  /** The key of the registered command handler */
  key: string;

  /** Optional arguments passed to the handler */
  args?: any;
}
