/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Global Form Commands
 *
 * Commands: clearForm, resetErrors, resetForm, setValue, setError, loadData, mergeData
 */

import type { CommandContext } from "../../types";

/**
 * Clears all data in the form.
 */
export const clearForm = async (context: CommandContext): Promise<void> => {
  context.setData({});
  context.setErrors({});
};

/**
 * Resets all errors in the form.
 */
export const resetErrors = async (context: CommandContext): Promise<void> => {
  context.setErrors({});
};

/**
 * Resets the form to its initial state.
 */
export const resetForm = async (
  context: CommandContext,
  payload?: { initialData?: any },
): Promise<void> => {
  context.setData(payload?.initialData || {});
  context.setErrors({});
};

/**
 * Loads data into the form.
 */
export const loadData = async (
  context: CommandContext,
  payload: any,
): Promise<void> => {
  context.setData(payload);
};

/**
 * Merges data into the existing form data.
 */
export const mergeData = async (
  context: CommandContext,
  payload: any,
): Promise<void> => {
  context.setData({ ...context.data, ...payload });
};

/**
 * Sets a value at a specific path.
 */
export const setValue = async (
  context: CommandContext,
  payload: { path: string; value: any },
): Promise<void> => {
  context.setValue(payload.path, payload.value);
};

/**
 * Sets errors at a specific path.
 */
export const setError = async (
  context: CommandContext,
  payload: { path: string; errors: string[] },
): Promise<void> => {
  context.setError(payload.path, payload.errors);
};
