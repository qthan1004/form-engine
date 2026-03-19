/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Form Core API
 *
 * Core API functions for interacting with form state.
 * Uses StateAccessor pattern — no React dependency.
 */

import { getEvent } from "./registry/events";
import { getCommand } from "./registry/commands";
import type {
  EventDefinition,
  CommandContext,
  FieldSchema,
  FormEngineAPI,
  StateAccessor,
} from "./types";
import { getValueByPath, setValueByPath, deepClone } from "../utils";

/**
 * Creates the Form Engine API.
 *
 * @param accessor - StateAccessor for reading current state (framework-agnostic)
 * @param setData - Function to update data
 * @param setErrors - Function to update errors
 * @returns Form engine API object
 */
export function createFormEngineAPI(
  accessor: StateAccessor,
  setData: (data: Record<string, any>) => void,
  setErrors: (errors: Record<string, string[]>) => void,
): FormEngineAPI {
  // ── Event Bus (Pub/Sub) ──
  const listeners: Record<string, Array<(...args: any[]) => void>> = {};

  const on = (event: string, listener: (...args: any[]) => void) => {
    if (!listeners[event]) listeners[event] = [];
    listeners[event].push(listener);
    return () => {
      listeners[event] = listeners[event].filter((l) => l !== listener);
    };
  };

  const emit = (event: string, ...args: any[]) => {
    if (listeners[event]) {
      listeners[event].forEach((l) => l(...args));
    }
  };

  /**
   * Gets a value at a specific path.
   */
  const getValue = (path: string): any => {
    return getValueByPath(accessor.getData(), path);
  };

  /**
   * Updates a value at a specific path.
   */
  const setValue = (path: string, value: any): void => {
    const newData = setValueByPath(accessor.getData(), path, value);
    setData(newData);
  };

  /**
   * Gets the list of errors at a specific path.
   */
  const getError = (path: string): string[] => {
    return getValueByPath(accessor.getErrors(), path, []);
  };

  /**
   * Updates the list of errors at a specific path.
   */
  const setError = (path: string, errors: string[]): void => {
    const newErrors = setValueByPath(accessor.getErrors(), path, errors);
    setErrors(newErrors);
  };

  /**
   * Gets a snapshot of current data.
   */
  const getData = (): Record<string, any> => {
    return deepClone(accessor.getData());
  };

  /**
   * Gets a snapshot of current errors.
   */
  const getErrors = (): Record<string, string[]> => {
    return deepClone(accessor.getErrors());
  };

  /**
   * Executes a sequence of events.
   * Events are run sequentially, each receiving the result of the previous one.
   */
  const executeEvents = async (
    events: EventDefinition[],
    path: string,
    initialValue: any,
    field: FieldSchema,
  ): Promise<any> => {
    let currentValue = initialValue;
    let currentData = deepClone(accessor.getData());
    let currentErrors = deepClone(accessor.getErrors());

    // Inject the new value into currentData so event handlers see the latest value
    // (accessor.getData() may be stale if React hasn't re-rendered yet)
    currentData = setValueByPath(currentData, path, initialValue);

    for (const eventDef of events) {
      const eventHandler = getEvent(eventDef.key);

      if (!eventHandler) {
        console.warn(`Event "${eventDef.key}" is not registered. Skipping.`);
        continue;
      }

      // Inject custom validation message from schema if it exists
      const customMessage = field.validationMessages?.[eventDef.key];
      const eventArgs = customMessage
        ? { ...(eventDef.args || {}), message: customMessage }
        : eventDef.args;

      // Create event context
      const context = {
        value: currentValue,
        data: currentData,
        errors: currentErrors,
        path,
        setValue: (p: string, v: any) => {
          currentData = setValueByPath(currentData, p, v);
          context.data = currentData;
        },
        setError: (p: string, e: string[]) => {
          currentErrors = setValueByPath(currentErrors, p, e);
          context.errors = currentErrors;
        },
        getValue: (p: string) => getValueByPath(currentData, p),
        getError: (p: string) => getValueByPath(currentErrors, p, []),
        executeCommand: (key: string, payload?: any) =>
          executeCommand(key, payload),
      };

      try {
        // Execute event handler logic
        const result = await eventHandler(context, eventArgs);

        // If handler returns a new value, use it
        if (result !== undefined) {
          currentValue = result;
        } else {
          // Otherwise use potentially modified context.value
          currentValue = context.value;
        }

        // Update data and errors from context (they might have changed)
        currentData = context.data;
        currentErrors = context.errors;
      } catch (error) {
        console.error(`Error executing event "${eventDef.key}":`, error);
        // Add error message to the field
        currentErrors = setValueByPath(currentErrors, path, [
          ...getValueByPath(currentErrors, path, []),
          `Event execution error: ${error}`,
        ]);
      }
    }

    // Persist the final transformed value back into currentData
    // (transform events like trim/lowercase return new values but don't call context.setValue)
    currentData = setValueByPath(currentData, path, currentValue);

    // Apply accumulated changes
    if (currentData !== accessor.getData()) {
      setData(currentData);
    }
    if (currentErrors !== accessor.getErrors()) {
      setErrors(currentErrors);
    }

    return currentValue;
  };

  /**
   * Executes a command.
   */
  const executeCommand = async (key: string, payload?: any): Promise<any> => {
    const commandHandler = getCommand(key);

    if (!commandHandler) {
      console.warn(`Command "${key}" is not registered.`);
      return;
    }

    // Create command context
    const context: CommandContext = {
      data: deepClone(accessor.getData()),
      errors: deepClone(accessor.getErrors()),
      schema: accessor.getSchema(),
      setValue: (path: string, value: any) => {
        context.data = setValueByPath(context.data, path, value);
      },
      setError: (path: string, errors: string[]) => {
        context.errors = setValueByPath(context.errors, path, errors);
      },
      getValue: (path: string) => getValueByPath(context.data, path),
      getError: (path: string) => getValueByPath(context.errors, path, []),
      setData: (data: Record<string, any>) => {
        context.data = data;
      },
      setErrors: (errors: Record<string, string[]>) => {
        context.errors = errors;
      },
      executeEvents: (
        events: EventDefinition[],
        path: string,
        value: any,
        f: FieldSchema,
      ) => executeEvents(events, path, value, f),
      executeCommand: (k: string, p?: any) => executeCommand(k, p),
    };

    try {
      // Execute command handler logic
      const result = await commandHandler(context, payload);

      // Always apply changes from context (commands can modify data/errors)
      setData(context.data);
      setErrors(context.errors);

      // Automatically emit an event that this command finished
      emit(`command:${key}:success`, payload, result);

      return result;
    } catch (error) {
      console.error(`Error executing command "${key}":`, error);
      throw error;
    }
  };

  return {
    getValue,
    setValue,
    getError,
    setError,
    getData,
    getErrors,
    executeEvents,
    executeCommand,
    on,
    emit,
  };
}
