/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Hydration Plugin
 *
 * Per-instance plugin that manages:
 * - Hydration (atomic data loading for edit/update mode)
 * - Dirty tracking (compare current vs initial values)
 * - Touched tracking (field interaction state)
 * - Reset / ClearAll operations
 *
 * Uses core API — does NOT import from renderer.
 *
 * @example
 * ```ts
 * const hydration = createHydrationPlugin();
 *
 * const { api } = useFormEngine(data, errors, schema, setData, setErrors, {
 *   plugins: [hydration]
 * });
 *
 * // Load data from API
 * hydration.hydrate(apiData);
 *
 * // Check dirty state
 * hydration.isDirty("email"); // true/false
 * hydration.getDirtyFields(); // ["email", "name"]
 *
 * // Reset to initial values
 * hydration.reset();
 * ```
 */

import type { FormEngineAPI, StateAccessor } from "../../form-core";
import { deepClone, isEqual } from "../../utils";
import type { SetDataFn, SetErrorsFn } from "../types";

/**
 * HydrationPlugin instance interface.
 */
export interface HydrationPluginInstance {
  /** Plugin name */
  name: string;

  /** Install into a form instance */
  install: (
    api: FormEngineAPI,
    accessor: StateAccessor,
    setData: SetDataFn,
    setErrors: SetErrorsFn,
  ) => void;

  /**
   * Hydrate form with external data (e.g., from API).
   * Atomic operation: replace values → reset errors → reset touched → snapshot initialValues.
   */
  hydrate: (data: Record<string, any>) => void;

  /**
   * Reset form to initialValues.
   * Restores values to the last hydrated/initial state.
   * Clears errors, touched, and dirty.
   */
  reset: () => void;

  /**
   * Clear all form state.
   * Sets values to {}, errors to {}, and resets all tracking.
   */
  clearAll: () => void;

  /**
   * Set initial values baseline for dirty comparison.
   * Does NOT change current form values.
   */
  setInitialValues: (data: Record<string, any>) => void;

  /**
   * Get the initial values snapshot.
   */
  getInitialValues: () => Record<string, any>;

  /**
   * Check if a field (or the entire form) is dirty.
   * @param path — specific field path. If omitted, checks entire form.
   */
  isDirty: (path?: string) => boolean;

  /**
   * Get list of dirty field paths.
   */
  getDirtyFields: () => string[];

  /**
   * Check if a field (or the entire form) has been touched.
   * @param path — specific field path. If omitted, checks entire form.
   */
  isTouched: (path?: string) => boolean;

  /**
   * Mark a field as touched (typically called on blur).
   */
  markTouched: (path: string) => void;

  /**
   * Get the touched map.
   */
  getTouchedFields: () => string[];
}

/**
 * Creates a HydrationPlugin instance.
 *
 * Each form should create its own instance — state is scoped per-form.
 */
export const createHydrationPlugin = (): HydrationPluginInstance => {
  // Per-instance state
  let initialValues: Record<string, any> = {};
  let touched: Record<string, boolean> = {};
  let dirty: Record<string, boolean> = {};

  // References to core API (set during install)
  let _api: FormEngineAPI | null = null;
  let _accessor: StateAccessor | null = null;
  let _setData: SetDataFn | null = null;
  let _setErrors: SetErrorsFn | null = null;

  /**
   * Ensures plugin has been installed before calling methods.
   */
  const ensureInstalled = (): void => {
    if (!_api || !_accessor || !_setData || !_setErrors) {
      throw new Error(
        "[HydrationPlugin] Plugin not installed. Call install() first.",
      );
    }
  };

  /**
   * Recomputes dirty map by comparing current values against initialValues.
   */
  const recomputeDirty = (currentData: Record<string, any>): void => {
    const newDirty: Record<string, boolean> = {};

    // Check all keys in initialValues
    for (const key of Object.keys(initialValues)) {
      const initial = initialValues[key];
      const current = currentData[key];
      newDirty[key] = !isEqual(initial, current);
    }

    // Check keys in current data that aren't in initialValues
    for (const key of Object.keys(currentData)) {
      if (!(key in initialValues)) {
        // Field exists in current but not in initial → dirty
        newDirty[key] = currentData[key] !== undefined && currentData[key] !== "";
      }
    }

    dirty = newDirty;
  };



  return {
    name: "hydration",

    install: (api, accessor, setData, setErrors) => {
      _api = api;
      _accessor = accessor;
      _setData = setData;
      _setErrors = setErrors;

      // Snapshot current data as initial values
      initialValues = deepClone(accessor.getData());
      touched = {};
      dirty = {};
    },

    hydrate: (data) => {
      ensureInstalled();

      // 1. Replace values (atomic)
      const newData = deepClone(data);
      _setData!(newData);

      // 2. Reset errors
      _setErrors!({});

      // 3. Reset touched
      touched = {};

      // 4. Snapshot as new initialValues
      initialValues = deepClone(newData);

      // 5. Reset dirty (all fields are clean after hydration)
      dirty = {};

      // 6. Notify other plugins (like DirtyTracking) that baseline was reset
      _api!.emit("form:hydrate", newData);
    },

    reset: () => {
      ensureInstalled();

      // Restore values to initialValues
      _setData!(deepClone(initialValues));

      // Clear errors
      _setErrors!({});

      // Reset tracking
      touched = {};
      dirty = {};

      // Notify other plugins — pass initialValues directly to avoid
      // reading stale accessor data (React setState is async)
      _api!.emit("form:reset", initialValues);
    },

    clearAll: () => {
      ensureInstalled();

      // Clear everything
      _setData!({});
      _setErrors!({});

      // Reset all tracking
      initialValues = {};
      touched = {};
      dirty = {};

      // Notify other plugins
      _api!.emit("form:clear");
    },

    setInitialValues: (data) => {
      initialValues = deepClone(data);

      // Recompute dirty if installed
      if (_accessor) {
        recomputeDirty(_accessor.getData());
      }
    },

    getInitialValues: () => {
      return deepClone(initialValues);
    },

    isDirty: (path?) => {
      if (path) {
        return dirty[path] === true;
      }
      // Entire form is dirty if any field is dirty
      return Object.values(dirty).some((d) => d === true);
    },

    getDirtyFields: () => {
      return Object.entries(dirty)
        .filter(([, isDirty]) => isDirty)
        .map(([path]) => path);
    },

    isTouched: (path?) => {
      if (path) {
        return touched[path] === true;
      }
      // Entire form is touched if any field is touched
      return Object.values(touched).some((t) => t === true);
    },

    markTouched: (path) => {
      touched[path] = true;

      // Also recompute dirty for this field when touched
      if (_accessor) {
        const currentValue = _accessor.getData()[path];
        const initialValue = initialValues[path];
        dirty[path] = !isEqual(currentValue, initialValue);
      }
    },

    getTouchedFields: () => {
      return Object.entries(touched)
        .filter(([, isTouched]) => isTouched)
        .map(([path]) => path);
    },
  };
};
