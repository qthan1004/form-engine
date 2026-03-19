/**
 * Registry Index
 *
 * Re-exports registries from form-core,
 * plus the React-specific component registry.
 */

// Re-export event and command registries from form-core
export {
  registerEvent,
  getEvent,
  hasEvent,
  unregisterEvent,
  getRegisteredEventKeys,
  clearEventRegistry,
  registerCommand,
  getCommand,
  hasCommand,
  unregisterCommand,
  getRegisteredCommandKeys,
  clearCommandRegistry,
} from "../../form-core";

// React-specific component registry
export * from "./components";
