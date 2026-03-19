/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Dirty Tracking Plugin
 *
 * Tracks which form fields have been modified from their initial values.
 * Per-instance (factory pattern) — safe for multiple forms on the same page.
 *
 * Uses core API only — does NOT import from renderer.
 *
 * @example
 * ```ts
 * const dirty = createDirtyTracking();
 *
 * // In useFormEngine or component:
 * dirty.install(api, accessor, setData, setErrors);
 *
 * // After user changes a field:
 * dirty.trackChange("email", "new@email.com");
 *
 * // Check dirty state:
 * dirty.isDirty("email");       // true
 * dirty.isDirtyForm();          // true (any field is dirty)
 * dirty.getDirtyFields();       // ["email"]
 * dirty.getDirtyMap();          // { email: true, name: false }
 *
 * // Reset (e.g. after save):
 * dirty.resetSnapshot();        // current data becomes new baseline
 * dirty.resetSnapshot(newData); // specific data becomes new baseline
 * ```
 */

import type { FormEngineAPI, StateAccessor } from "../../form-core";
import { deepClone, isEqual, getValueByPath } from "../../utils";
import type { SetDataFn, SetErrorsFn } from "../types";

/**
 * Return type of createDirtyTracking — all methods available to consumers.
 */
export interface DirtyTrackingPlugin {
  name: string;

  /** Install into a form instance. Called by useFormEngine. */
  install: (
    api: FormEngineAPI,
    accessor: StateAccessor,
    setData: SetDataFn,
    setErrors: SetErrorsFn,
  ) => void;

  /**
   * Track a field change. Call this whenever a field value changes.
   * Compares the new value against the initial snapshot.
   */
  trackChange: (path: string, value: any) => void;

  /**
   * Check if a specific field is dirty (different from initial value).
   */
  isDirty: (path: string) => boolean;

  /**
   * Check if ANY field in the form has changed.
   */
  isDirtyForm: () => boolean;

  /**
   * Get a list of all dirty field paths.
   */
  getDirtyFields: () => string[];

  /**
   * Get the full dirty map { path: boolean }.
   */
  getDirtyMap: () => Record<string, boolean>;

  /**
   * Get the initial value of a field (from the snapshot).
   */
  getInitialValue: (path: string) => any;

  /**
   * Get the full initial data snapshot (deep clone).
   */
  getInitialData: () => Record<string, any>;

  /**
   * Reset the baseline snapshot.
   * - No args: uses current form data as new baseline.
   * - With data: uses provided data as new baseline.
   */
  resetSnapshot: (data?: Record<string, any>) => void;

  /**
   * Clear all dirty tracking state.
   * Useful for clearForm / resetForm flows.
   */
  clear: () => void;
}

/**
 * Factory: creates a new Dirty Tracking plugin instance.
 */
export const createDirtyTracking = (): DirtyTrackingPlugin => {
  // ── Private state (scoped to this instance) ──
  let _accessor: StateAccessor | null = null;
  let initialSnapshot: Record<string, any> = {};
  let dirtyMap: Record<string, boolean> = {};

  return {
    name: "dirty-tracking",

    install: (_api, accessor) => {
      _accessor = accessor;
      // Take snapshot of initial data as the baseline
      initialSnapshot = deepClone(accessor.getData());
      dirtyMap = {};

      // Listen for hydration events to re-baseline automatically
      _api.on("form:hydrate", (newData: Record<string, any>) => {
        initialSnapshot = deepClone(newData);
        dirtyMap = {};
      });

      _api.on("form:reset", (restoredData: Record<string, any>) => {
        // Use the data passed via event — accessor may still hold stale state
        initialSnapshot = deepClone(restoredData ?? _accessor!.getData());
        dirtyMap = {};
      });

      _api.on("form:clear", () => {
        initialSnapshot = {};
        dirtyMap = {};
      });
    },

    trackChange: (path: string, value: any) => {
      const initialValue = getValueByPath(initialSnapshot, path);
      dirtyMap[path] = !isEqual(value, initialValue);
    },

    isDirty: (path: string) => {
      return dirtyMap[path] === true;
    },

    isDirtyForm: () => {
      return Object.values(dirtyMap).some((dirty) => dirty === true);
    },

    getDirtyFields: () => {
      return Object.entries(dirtyMap)
        .filter(([, dirty]) => dirty === true)
        .map(([path]) => path);
    },

    getDirtyMap: () => {
      return { ...dirtyMap };
    },

    getInitialValue: (path: string) => {
      return getValueByPath(initialSnapshot, path);
    },

    getInitialData: () => {
      return deepClone(initialSnapshot);
    },

    resetSnapshot: (data?: Record<string, any>) => {
      if (data) {
        initialSnapshot = deepClone(data);
      } else if (_accessor) {
        initialSnapshot = deepClone(_accessor.getData());
      }
      // Reset all dirty flags
      dirtyMap = {};
    },

    clear: () => {
      initialSnapshot = {};
      dirtyMap = {};
    },
  };
};
