/**
 * Commands Registry
 *
 * Manages registration and retrieval of global form commands.
 * Pure module — no framework dependency.
 */

import type { CommandHandler } from "../types/commands";

/**
 * Internal registry of command handlers.
 */
const commandRegistry: Record<string, CommandHandler> = {};

/**
 * Registers a new command handler.
 */
export const registerCommand = (key: string, handler: CommandHandler): void => {
  if (commandRegistry[key]) {
    console.warn(`Command "${key}" is already registered. Overwriting.`);
  }
  commandRegistry[key] = handler;
};

/**
 * Retrieves a registered command handler by key.
 */
export const getCommand = (key: string): CommandHandler | undefined => {
  return commandRegistry[key];
};

/**
 * Checks if a command is registered.
 */
export const hasCommand = (key: string): boolean => {
  return !!commandRegistry[key];
};

/**
 * Unregisters a command handler.
 */
export const unregisterCommand = (key: string): void => {
  delete commandRegistry[key];
};

/**
 * Returns a list of all registered command keys.
 */
export const getRegisteredCommandKeys = (): string[] => {
  return Object.keys(commandRegistry);
};

/**
 * Clears all registered commands.
 */
export const clearCommandRegistry = (): void => {
  Object.keys(commandRegistry).forEach((key) => {
    delete commandRegistry[key];
  });
};
