/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * useFormEngine Hook
 *
 * The main React hook to initialize and use the Form Engine.
 * Acts as a React adapter for the framework-agnostic form-core.
 *
 * Supports optional plugins (per-instance, factory pattern).
 */

import { useMemo, useRef } from "react";
import type { FormEngineOptions } from "../../form-plugins/types";
import { createFormEngineAPI } from "../../form-core";
import type { FormEngineAPI, FormSchema, StateAccessor } from "../types";

/**
 * Return type when plugins are provided.
 */
export interface FormEngineWithPlugins {
  api: FormEngineAPI;
  plugins: Record<string, any>;
}

/**
 * Hook to initialize and access the Form Engine API.
 *
 * @param data - Form data (controlled)
 * @param errors - Form errors (controlled)
 * @param schema - Form schema
 * @param onChange - Callback for data changes
 * @param onError - Callback for error changes
 * @param options - Optional config including plugins
 * @returns FormEngineAPI (no plugins) or { api, plugins } (with plugins)
 *
 * @example Without plugins (backward compatible)
 * ```ts
 * const api = useFormEngine(data, errors, schema, setData, setErrors);
 * ```
 *
 * @example With plugins
 * ```ts
 * const hydration = createHydrationPlugin();
 * const { api, plugins } = useFormEngine(data, errors, schema, setData, setErrors, {
 *   plugins: [hydration]
 * });
 * ```
 */
export function useFormEngine(
  data: Record<string, any>,
  errors: Record<string, string[]>,
  schema: FormSchema,
  onChange: (data: Record<string, any>) => void,
  onError?: (errors: Record<string, string[]>) => void,
): FormEngineAPI;
export function useFormEngine(
  data: Record<string, any>,
  errors: Record<string, string[]>,
  schema: FormSchema,
  onChange: (data: Record<string, any>) => void,
  onError: ((errors: Record<string, string[]>) => void) | undefined,
  options: FormEngineOptions,
): FormEngineWithPlugins;
export function useFormEngine(
  data: Record<string, any>,
  errors: Record<string, string[]>,
  schema: FormSchema,
  onChange: (data: Record<string, any>) => void,
  onError?: (errors: Record<string, string[]>) => void,
  options?: FormEngineOptions,
): FormEngineAPI | FormEngineWithPlugins {
  // Use refs to keep references stable across renders
  const dataRef = useRef(data);
  const errorsRef = useRef(errors);
  const schemaRef = useRef(schema);

  // Update refs on every render
  dataRef.current = data;
  errorsRef.current = errors;
  schemaRef.current = schema;

  const setErrors = onError || (() => {});

  // Create StateAccessor that wraps React refs
  const accessor: StateAccessor = useMemo(
    () => ({
      getData: () => dataRef.current,
      getErrors: () => errorsRef.current,
      getSchema: () => schemaRef.current,
    }),
    [],
  );

  // Create API instance (memoized)
  const api = useMemo(
    () => createFormEngineAPI(accessor, onChange, setErrors),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // Install plugins once (memoized)
  const installedPlugins = useMemo(() => {
    if (!options?.plugins?.length) return null;

    const map: Record<string, any> = {};
    for (const plugin of options.plugins) {
      plugin.install(api, accessor, onChange, setErrors);
      map[plugin.name] = plugin;
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Return with plugins if provided, otherwise just API (backward compatible)
  if (options?.plugins?.length && installedPlugins) {
    return { api, plugins: installedPlugins };
  }

  return api as FormEngineAPI;
}
