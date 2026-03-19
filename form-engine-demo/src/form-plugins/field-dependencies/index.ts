/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Field Dependencies Plugin
 *
 * Per-instance plugin that handles declarative field-to-field dependencies.
 * Configured via `dependencies` key in SchemaNode.
 *
 * Features:
 * - Filter options based on source field value (static mapping or async source)
 * - Auto-clear dependent field when source changes (user interaction only)
 * - Auto-set dependent value from mapping
 * - Disable dependent when source is empty
 * - Custom placeholder when source is empty
 *
 * Plugin coordination:
 * - Listens to "form:hydrate" → resolves dependencies WITHOUT clearing values
 * - Listens to "form:reset" / "form:clear" → resets internal state
 * - handleChange() is for USER interactions only → triggers clear/setValue
 *
 * @example
 * ```ts
 * // In schema:
 * city: {
 *   type: "select",
 *   label: "City",
 *   options: [...allCities],
 *   dependencies: {
 *     watch: "country",
 *     filterOptions: { mapping: { us: ["ny","la"], uk: ["london"] } },
 *     clearOnChange: true,
 *     disableWhenEmpty: true,
 *     emptyPlaceholder: "Select a country first",
 *   },
 * }
 *
 * // Usage:
 * const deps = createFieldDependencies(schema);
 * deps.install(api, accessor, setData, setErrors);
 *
 * // On user change:
 * deps.handleChange("country", "us", formData);
 *
 * // On render:
 * const overrides = deps.resolve("city", formData);
 * // → { options: [...filtered], disabled: false, placeholder: "Select city" }
 * ```
 */

import { getValueByPath } from "../../utils";
import { isEmpty } from "../../utils";
import type {
  FormSchema,
  FieldSchema,
  FieldDependency,
} from "../../form-core";
import type { FormEngineAPI, StateAccessor } from "../../form-core";
import { flattenSchema } from "../../form-core";
import type { SetDataFn, SetErrorsFn } from "../types";

// ── Types ─────────────────────────────────────────────────────

/**
 * Resolved overrides for a dependent field.
 * Merged into the field's props at render time.
 */
export interface DependencyOverrides {
  options?: Array<{ label: string; value: any }>;
  disabled?: boolean;
  placeholder?: string;
  value?: any;
}

/**
 * Map of field path → resolved overrides.
 */
export type DependencyOverridesMap = Record<string, DependencyOverrides>;

/**
 * Reverse index: source field → list of dependent field paths.
 */
type SourceIndex = Record<string, string[]>;

/**
 * Public API of the FieldDependencies plugin instance.
 */
export interface FieldDependenciesPlugin {
  name: string;

  install: (
    api: FormEngineAPI,
    accessor: StateAccessor,
    setData: SetDataFn,
    setErrors: SetErrorsFn,
  ) => void;

  /**
   * Called when a USER changes a field value.
   * Triggers clearOnChange, setValue, and re-resolves dependents.
   * Do NOT call this during hydration — the plugin handles that via events.
   *
   * @returns paths that were modified (cleared/set)
   */
  handleChange: (
    sourcePath: string,
    newValue: any,
    currentData: Record<string, any>,
  ) => string[];

  /**
   * Resolve overrides for one dependent field.
   * Returns undefined if the field has no dependencies.
   */
  resolve: (
    path: string,
    data: Record<string, any>,
  ) => DependencyOverrides | undefined;

  /**
   * Resolve overrides for ALL fields with dependencies.
   */
  resolveAll: (data: Record<string, any>) => DependencyOverridesMap;

  /**
   * Check if a source field has any dependents.
   */
  hasDependents: (sourcePath: string) => boolean;

  /**
   * Get all fields that depend on a given source.
   */
  getDependents: (sourcePath: string) => string[];
}

// ── Helpers ───────────────────────────────────────────────────

/**
 * Resolves overrides for a single field given its dependency config + data.
 */
function resolveField(
  field: FieldSchema,
  dep: FieldDependency,
  data: Record<string, any>,
): DependencyOverrides {
  const sourceValue = getValueByPath(data, dep.watch);
  const sourceEmpty = isEmpty(sourceValue);
  const overrides: DependencyOverrides = {};

  // 1. Filter options
  if (dep.filterOptions) {
    if (dep.filterOptions.mapping && !sourceEmpty) {
      const allowedValues = dep.filterOptions.mapping[String(sourceValue)];
      if (allowedValues && field.options) {
        overrides.options = field.options.filter((opt) =>
          allowedValues.includes(opt.value),
        );
      } else {
        // No mapping entry for this source value → empty options
        overrides.options = [];
      }
    } else if (sourceEmpty) {
      overrides.options = [];
    }
    // Note: async `source` is handled in handleChange, not here
  }

  // 2. setValue
  if (dep.setValue && !sourceEmpty) {
    const mappedValue = dep.setValue.mapping[String(sourceValue)];
    overrides.value =
      mappedValue !== undefined ? mappedValue : dep.setValue.fallback;
  }

  // 3. disableWhenEmpty
  if (dep.disableWhenEmpty) {
    overrides.disabled = sourceEmpty;
  }

  // 4. emptyPlaceholder
  if (dep.emptyPlaceholder && sourceEmpty) {
    overrides.placeholder = dep.emptyPlaceholder;
  }

  return overrides;
}

// ── Plugin Factory ────────────────────────────────────────────

/**
 * Creates a FieldDependencies plugin instance for a given schema.
 */
export const createFieldDependencies = (
  schema: FormSchema,
): FieldDependenciesPlugin => {
  // Flat field index
  let fieldIndex: Record<string, FieldSchema> = {};

  // Reverse index: source → dependent paths
  let sourceIndex: SourceIndex = {};

  // All fields with dependencies
  let depFields: string[] = [];

  // Async options cache (to avoid re-fetching)
  const asyncOptionsCache: Record<string, Array<{ label: string; value: any }>> = {};

  // References set during install
  let _api: FormEngineAPI | null = null;
  let _accessor: StateAccessor | null = null;
  let _setData: SetDataFn | null = null;
  let _setErrors: SetErrorsFn | null = null;

  /**
   * Build indexes from schema.
   */
  const buildIndex = (s: FormSchema) => {
    fieldIndex = {};
    sourceIndex = {};
    depFields = [];

    if (!s || s.type !== "object") return;
    const flat = flattenSchema(s);

    for (const [path, field] of Object.entries(flat)) {
      fieldIndex[path] = field;

      if (field.dependencies) {
        depFields.push(path);
        const watchPath = field.dependencies.watch;

        if (!sourceIndex[watchPath]) {
          sourceIndex[watchPath] = [];
        }
        sourceIndex[watchPath].push(path);
      }
    }
  };

  // Initial index
  buildIndex(schema);

  return {
    name: "field-dependencies",

    install: (api, accessor, setData, setErrors) => {
      _api = api;
      _accessor = accessor;
      _setData = setData;
      _setErrors = setErrors;

      // Re-index
      buildIndex(schema);

      // ── Event listeners for plugin coordination ──

      // Hydration: resolve all deps, but do NOT clear values
      api.on("form:hydrate", (newData: Record<string, any>) => {
        // Just trigger async source fetches if any
        for (const path of depFields) {
          const field = fieldIndex[path];
          const dep = field?.dependencies;
          if (dep?.filterOptions?.source) {
            const sourceValue = getValueByPath(newData, dep.watch);
            if (!isEmpty(sourceValue)) {
              // Fire-and-forget async options load
              dep.filterOptions.source(sourceValue).then((options) => {
                asyncOptionsCache[path] = options;
                // Trigger re-render by emitting event
                _api?.emit("dep:options-loaded", { path, options });
              });
            }
          }
        }
      });

      // Reset: clear async cache
      api.on("form:reset", () => {
        Object.keys(asyncOptionsCache).forEach(
          (key) => delete asyncOptionsCache[key],
        );
      });

      // Clear: clear everything
      api.on("form:clear", () => {
        Object.keys(asyncOptionsCache).forEach(
          (key) => delete asyncOptionsCache[key],
        );
      });
    },

    handleChange: (sourcePath, _newValue, currentData) => {
      const dependents = sourceIndex[sourcePath];
      if (!dependents || dependents.length === 0) return [];

      const modifiedPaths: string[] = [];
      const dataUpdates: Record<string, any> = {};
      const errorClears: string[] = [];

      for (const depPath of dependents) {
        const field = fieldIndex[depPath];
        const dep = field?.dependencies;
        if (!dep) continue;

        // clearOnChange: clear the dependent field's value
        if (dep.clearOnChange) {
          dataUpdates[depPath] = undefined;
          errorClears.push(depPath);
          modifiedPaths.push(depPath);
        }

        // setValue: auto-set value from mapping
        if (dep.setValue) {
          const sourceValue = getValueByPath(currentData, dep.watch);
          if (!isEmpty(sourceValue)) {
            const mappedValue = dep.setValue.mapping[String(sourceValue)];
            const resolvedValue =
              mappedValue !== undefined
                ? mappedValue
                : dep.setValue.fallback;
            if (resolvedValue !== undefined) {
              dataUpdates[depPath] = resolvedValue;
              modifiedPaths.push(depPath);
            }
          }
        }

        // Async options source: fire fetch
        if (dep.filterOptions?.source) {
          const sourceValue = getValueByPath(currentData, dep.watch);
          if (!isEmpty(sourceValue)) {
            dep.filterOptions.source(sourceValue).then((options) => {
              asyncOptionsCache[depPath] = options;
              _api?.emit("dep:options-loaded", { path: depPath, options });
            });
          } else {
            delete asyncOptionsCache[depPath];
          }
        }
      }

      // Apply data updates
      if (Object.keys(dataUpdates).length > 0 && _accessor && _setData) {
        const current = _accessor.getData();
        const updated = { ...current };
        for (const [path, value] of Object.entries(dataUpdates)) {
          if (value === undefined) {
            // Clear: for dot-path fields use simple key delete on top-level
            // For deeply nested, use setValueByPath — but for now support top-level
            delete updated[path];
          } else {
            updated[path] = value;
          }
        }
        _setData(updated);
      }

      // Clear errors for modified fields
      if (errorClears.length > 0 && _accessor && _setErrors) {
        const currentErrors = _accessor.getErrors();
        const updatedErrors = { ...currentErrors };
        for (const path of errorClears) {
          delete updatedErrors[path];
        }
        _setErrors(updatedErrors);
      }

      return modifiedPaths;
    },

    resolve: (path, data) => {
      const field = fieldIndex[path];
      const dep = field?.dependencies;
      if (!field || !dep) return undefined;

      const overrides = resolveField(field, dep, data);

      // Merge async options if available
      if (asyncOptionsCache[path]) {
        overrides.options = asyncOptionsCache[path];
      }

      return overrides;
    },

    resolveAll: (data) => {
      const result: DependencyOverridesMap = {};

      for (const path of depFields) {
        const field = fieldIndex[path];
        const dep = field?.dependencies;
        if (!field || !dep) continue;

        const overrides = resolveField(field, dep, data);

        // Merge async options
        if (asyncOptionsCache[path]) {
          overrides.options = asyncOptionsCache[path];
        }

        result[path] = overrides;
      }

      return result;
    },

    hasDependents: (sourcePath) => {
      return (sourceIndex[sourcePath]?.length ?? 0) > 0;
    },

    getDependents: (sourcePath) => {
      return sourceIndex[sourcePath] || [];
    },
  };
};
