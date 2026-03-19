/**
 * Form Engine — Main Entry Point (React Adapter)
 *
 * This is the React adapter layer for the form-core engine.
 * It re-exports everything from form-core plus React-specific
 * components, hooks, and initialization.
 *
 * @example
 * ```tsx
 * import { initializeFormEngine, FormEngineRenderer } from './form-engine';
 *
 * // Initialize once at app startup
 * initializeFormEngine();
 *
 * function MyForm() {
 *   const [data, setData] = useState({});
 *   const [errors, setErrors] = useState({});
 *
 *   return (
 *     <FormEngineRenderer
 *       data={data}
 *       errors={errors}
 *       schema={mySchema}
 *       onChange={setData}
 *       onError={setErrors}
 *     />
 *   );
 * }
 * ```
 */

// Re-export everything from form-core for convenience
export * from "../form-core";

// React-specific types (FieldProps, FormEngineProps, FieldComponent)
export * from "./types";

// React-specific registries (component registry)
export { registerComponent, getComponent, hasComponent, unregisterComponent, getRegisteredComponentTypes, clearComponentRegistry } from "./registry/components";

// React hooks
export * from "./hooks";

// React components
export * from "./components";

// Helpers (initialization + utilities)
export * from "./helpers";

// Plugins (per-instance, factory pattern)
export * from "./plugins";
