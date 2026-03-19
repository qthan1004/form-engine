/**
 * Form Core — Main Entry Point
 *
 * A framework-agnostic form engine core.
 * Contains all logic for state management, event pipeline,
 * command execution, validation, and plugin system.
 *
 * NO framework dependency (React, Vue, etc.).
 * Framework adapters (like form-engine for React) depend on this package.
 *
 * @example
 * ```ts
 * import { initializeFormCore, createFormEngineAPI } from './form-core';
 *
 * // Initialize once at app startup
 * initializeFormCore();
 *
 * // Create API with a state accessor
 * const api = createFormEngineAPI(
 *   {
 *     getData: () => currentData,
 *     getErrors: () => currentErrors,
 *     getSchema: () => schema,
 *   },
 *   (data) => { currentData = data; },
 *   (errors) => { currentErrors = errors; },
 * );
 * ```
 */

// Types
export * from "./types";

// Utilities

// Registry (event + command only — component registry is adapter's job)
export * from "./registry";

// Core API
export { createFormEngineAPI } from "./api";

// Built-in event handlers, validators, and commands
export * from "./builtins";

// Schema validation
export * from "./validation";

// Schema utilities
export { flattenSchema } from "./utils/flattenSchema";

// Main initialization
export { initializeFormCore } from "./builtins";
