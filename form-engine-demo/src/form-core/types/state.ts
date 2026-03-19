/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Form State Type Definitions
 *
 * Defines the internal state model, lifecycle phases, and plugin interface.
 * These are new types from the v2 architecture that did not exist before.
 */

import type { FormSchema } from "./schema";

/**
 * Complete form state model.
 */
export interface FormState {
  /** Current form values */
  values: Record<string, any>;

  /** Current validation errors per field */
  errors: Record<string, string[]>;

  /** Whether each field has been interacted with (focus/blur/change) */
  touched: Record<string, boolean>;

  /** Whether each field's value differs from initialValues */
  dirty: Record<string, boolean>;

  /** Derived from errors — true if no errors exist */
  isValid: boolean;

  /** Snapshot of values at initialization or after hydration */
  initialValues: Record<string, any>;
}

/**
 * Lifecycle phases of the form engine.
 */
export type FormLifecyclePhase =
  | "INIT"
  | "READY"
  | "HYDRATING"
  | "SUBMITTING"
  | "VALIDATING";

/**
 * Lifecycle hooks that plugins or consumers can subscribe to.
 */
export interface FormLifecycle {
  onInit?: () => void;
  onReady?: () => void;
  onBeforeSubmit?: () => void;
  onAfterSubmit?: () => void;
  onBeforeValidate?: () => void;
  onAfterValidate?: () => void;
  onBeforeHydrate?: () => void;
  onAfterHydrate?: () => void;
}

/**
 * Configuration for creating a FormEngineCore instance.
 */
export interface FormEngineCoreConfig {
  /** The form schema */
  schema: FormSchema;

  /** Initial values to populate the form */
  initialValues?: Record<string, any>;

  /** Plugins to install */
  plugins?: FormPlugin[];
}

/**
 * Plugin interface for extending the form engine.
 */
export interface FormPlugin {
  /** Unique name for the plugin */
  name: string;

  /** Called when the plugin is installed into the engine */
  install: (engine: FormEngineCoreLike) => void;
}

/**
 * Minimal interface of FormEngineCore that plugins can interact with.
 * This avoids circular dependencies — plugins don't need the full class.
 */
export interface FormEngineCoreLike {
  /** Get current state snapshot */
  getState: () => FormState;

  /** Subscribe to state changes */
  subscribe: (listener: (state: FormState) => void) => () => void;

  /** Register a lifecycle hook */
  onLifecycle: (hook: keyof FormLifecycle, callback: () => void) => void;

  /** Register additional commands */
  registerCommand: (key: string, handler: any) => void;

  /** Register additional events */
  registerEvent: (key: string, handler: any) => void;
}
