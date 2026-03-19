/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Plugin Type Definitions
 *
 * Shared interface that all form-engine plugins must implement.
 * Plugins use core's API to read/write state — they do NOT import from renderer.
 */

import type { FormEngineAPI, StateAccessor } from "../form-core";

/**
 * Function to update form data.
 */
export type SetDataFn = (data: Record<string, any>) => void;

/**
 * Function to update form errors.
 */
export type SetErrorsFn = (errors: Record<string, string[]>) => void;

/**
 * Interface that all plugins must implement.
 *
 * Plugins are per-instance (factory pattern) — each form gets its own plugin instance.
 * Plugins use core API functions and do NOT import from renderer.
 */
export interface FormEnginePlugin {
  /** Unique plugin name */
  name: string;

  /**
   * Called when the plugin is installed into a form instance.
   * Receives core API + state accessor + setters for reading/writing state.
   */
  install: (
    api: FormEngineAPI,
    accessor: StateAccessor,
    setData: SetDataFn,
    setErrors: SetErrorsFn,
  ) => void;
}

/**
 * Options for useFormEngine hook.
 */
export interface FormEngineOptions {
  /** Plugins to install for this form instance */
  plugins?: FormEnginePlugin[];
}
