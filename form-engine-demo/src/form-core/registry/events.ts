/**
 * Event Registry
 *
 * Manages registration and retrieval of event handlers.
 * Pure module — no framework dependency.
 */

import type { EventHandler } from "../types/events";

/**
 * Global event registry
 * Maps event keys to their corresponding handler functions
 */
const eventRegistry: Map<string, EventHandler> = new Map();

/**
 * Registers a new event handler.
 */
export function registerEvent(key: string, handler: EventHandler): void {
  if (eventRegistry.has(key)) {
    console.warn(`Event "${key}" is already registered. Overwriting.`);
  }
  eventRegistry.set(key, handler);
}

/**
 * Retrieves a registered event handler by key.
 */
export function getEvent(key: string): EventHandler | undefined {
  return eventRegistry.get(key);
}

/**
 * Checks if an event is registered.
 */
export function hasEvent(key: string): boolean {
  return eventRegistry.has(key);
}

/**
 * Unregisters an event.
 */
export function unregisterEvent(key: string): void {
  eventRegistry.delete(key);
}

/**
 * Retrieves all registered event keys.
 */
export function getRegisteredEventKeys(): string[] {
  return Array.from(eventRegistry.keys());
}

/**
 * Clears the entire event registry.
 */
export function clearEventRegistry(): void {
  eventRegistry.clear();
}
