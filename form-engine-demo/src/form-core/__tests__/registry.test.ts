/**
 * Unit Tests — form-core/registry (events + commands)
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  registerEvent,
  getEvent,
  hasEvent,
  unregisterEvent,
  getRegisteredEventKeys,
  clearEventRegistry,
} from "../registry/events";
import {
  registerCommand,
  getCommand,
  hasCommand,
  unregisterCommand,
  getRegisteredCommandKeys,
  clearCommandRegistry,
} from "../registry/commands";

// ────────────────────────────────────────────────────────────
// Event Registry
// ────────────────────────────────────────────────────────────
describe("Event Registry", () => {
  beforeEach(() => {
    clearEventRegistry();
  });

  it("registers and retrieves an event handler", () => {
    const handler = vi.fn();
    registerEvent("testEvent", handler);
    expect(getEvent("testEvent")).toBe(handler);
  });

  it("returns undefined for unregistered events", () => {
    expect(getEvent("nonExistent")).toBeUndefined();
  });

  it("checks if an event exists", () => {
    registerEvent("myEvent", vi.fn());
    expect(hasEvent("myEvent")).toBe(true);
    expect(hasEvent("other")).toBe(false);
  });

  it("overwrites duplicate registrations with warning", () => {
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const handler1 = vi.fn();
    const handler2 = vi.fn();

    registerEvent("dup", handler1);
    registerEvent("dup", handler2);

    expect(getEvent("dup")).toBe(handler2);
    expect(spy).toHaveBeenCalledOnce();
    spy.mockRestore();
  });

  it("unregisters an event", () => {
    registerEvent("temp", vi.fn());
    unregisterEvent("temp");
    expect(hasEvent("temp")).toBe(false);
  });

  it("lists all registered event keys", () => {
    registerEvent("a", vi.fn());
    registerEvent("b", vi.fn());
    registerEvent("c", vi.fn());
    expect(getRegisteredEventKeys()).toEqual(["a", "b", "c"]);
  });

  it("clears the entire registry", () => {
    registerEvent("x", vi.fn());
    registerEvent("y", vi.fn());
    clearEventRegistry();
    expect(getRegisteredEventKeys()).toEqual([]);
  });
});

// ────────────────────────────────────────────────────────────
// Command Registry
// ────────────────────────────────────────────────────────────
describe("Command Registry", () => {
  beforeEach(() => {
    clearCommandRegistry();
  });

  it("registers and retrieves a command handler", () => {
    const handler = vi.fn();
    registerCommand("testCmd", handler);
    expect(getCommand("testCmd")).toBe(handler);
  });

  it("returns undefined for unregistered commands", () => {
    expect(getCommand("nonExistent")).toBeUndefined();
  });

  it("checks if a command exists", () => {
    registerCommand("myCmd", vi.fn());
    expect(hasCommand("myCmd")).toBe(true);
    expect(hasCommand("other")).toBe(false);
  });

  it("overwrites duplicate registrations with warning", () => {
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const handler1 = vi.fn();
    const handler2 = vi.fn();

    registerCommand("dup", handler1);
    registerCommand("dup", handler2);

    expect(getCommand("dup")).toBe(handler2);
    expect(spy).toHaveBeenCalledOnce();
    spy.mockRestore();
  });

  it("unregisters a command", () => {
    registerCommand("temp", vi.fn());
    unregisterCommand("temp");
    expect(hasCommand("temp")).toBe(false);
  });

  it("lists all registered command keys", () => {
    registerCommand("a", vi.fn());
    registerCommand("b", vi.fn());
    expect(getRegisteredCommandKeys()).toEqual(["a", "b"]);
  });

  it("clears the entire registry", () => {
    registerCommand("x", vi.fn());
    clearCommandRegistry();
    expect(getRegisteredCommandKeys()).toEqual([]);
  });
});
