import { describe, it, expect, vi } from "vitest";
import { createFormEngineAPI } from "../../form-core/api";
import type { StateAccessor } from "../../form-core/types/api";
import { createHydrationPlugin } from "../hydration";
import { createDirtyTracking } from "../dirty-tracking";

describe("Hydration + DirtyTracking Integration", () => {
  it("should reset dirty tracking baseline when hydration occurs", () => {
    // 1. Setup Form Engine with empty data
    let data: Record<string, any> = {};
    let errors: Record<string, string[]> = {};

    const setData = vi.fn((newData: Record<string, any>) => {
      data = newData;
    });
    const setErrors = vi.fn((newErrors: Record<string, string[]>) => {
      errors = newErrors;
    });

    const accessor: StateAccessor = {
      getData: () => data,
      getErrors: () => ({ ...errors }),
      getSchema: () => ({ type: "object", properties: {} }),
    };

    const api = createFormEngineAPI(accessor, setData, setErrors);

    // 2. Install Plugins
    const hydration = createHydrationPlugin();
    const dirtyTracking = createDirtyTracking();

    hydration.install(api, accessor, setData, setErrors);
    dirtyTracking.install(api, accessor, setData, setErrors);

    // Initial state: empty object
    expect(dirtyTracking.getInitialData()).toEqual({});
    expect(dirtyTracking.isDirtyForm()).toBe(false);

    // 3. User Issue Scenario: API returns data, we hydrate the form
    const apiData = { email: "user@example.com", name: "John" };
    hydration.hydrate(apiData);

    // The data should be updated in the React state proxy (setData mocked)
    expect(setData).toHaveBeenCalledWith(apiData);

    // CRITICAL FIX VERIFICATION:
    // Dirty tracking should have listened to the 'form:hydrate' event
    // and updated its baseline to match the new API data.
    expect(dirtyTracking.getInitialData()).toEqual(apiData);
    
    // The form should NOT be dirty immediately after hydration!
    expect(dirtyTracking.isDirty("email")).toBe(false);
    expect(dirtyTracking.isDirtyForm()).toBe(false);

    // 4. Now simulate actual user typing
    // Update the ref to simulate React state update
    data = { email: "user@changed.com", name: "John" };
    
    // User types in email input
    dirtyTracking.trackChange("email", "user@changed.com");

    // It should now correctly identify only the actual user change
    expect(dirtyTracking.isDirty("email")).toBe(true);
    expect(dirtyTracking.isDirty("name")).toBe(false);
    expect(dirtyTracking.isDirtyForm()).toBe(true);
    expect(dirtyTracking.getDirtyFields()).toEqual(["email"]);
  });
});
