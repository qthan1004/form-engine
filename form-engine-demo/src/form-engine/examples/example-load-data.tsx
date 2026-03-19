/**
 * Load Data Demo
 *
 * Demonstrates loading existing data into the form:
 * - Pre-populate form with existing data (edit mode)
 * - Load data from API/database
 * - Update vs Create mode
 */

import { useState, useEffect } from "react";
import {
  initializeFormEngine,
  FormEngineRenderer,
  useFormEngine,
} from "../index";
import type { FormSchema, LayoutSchema } from "../../form-core";

// Initialize the form engine
initializeFormEngine();

/**
 * Simulated user data (as if loaded from API/database)
 */
const mockUserData = {
  id: "user-123",
  username: "john_doe",
  email: "john.doe@example.com",
  firstName: "John",
  lastName: "Doe",
  age: 28,
  country: "us",
  city: "New York",
  bio: "Software developer passionate about building great user experiences.",
  newsletter: true,
  createdAt: "2023-01-15",
};

/**
 * User Profile Schema — field definitions
 */
const profileFormSchema: FormSchema = {
  type: "object",
  metadata: {
    title: "Edit User Profile",
    description: "Update your profile information",
  },
  properties: {
    username: {
      type: "input",
      label: "Username",
      placeholder: "Enter username",
      required: true,
      events: [
        { key: "trim" },
        { key: "lowercase" },
        { key: "validateRequired", trigger: "submit" },
        { key: "validateAlphanumeric", trigger: "change" },
        { key: "validateNoSpaces", trigger: "change" },
      ],
    },
    email: {
      type: "email",
      label: "Email Address",
      placeholder: "your.email@example.com",
      required: true,
      events: [
        { key: "trim" },
        { key: "lowercase" },
        { key: "validateRequired", trigger: "submit" },
        { key: "validateEmail", trigger: "change" },
      ],
    },
    firstName: {
      type: "input",
      label: "First Name",
      placeholder: "Enter first name",
      required: true,
      events: [
        { key: "trim" },
        { key: "validateRequired", trigger: "submit" },
      ],
    },
    lastName: {
      type: "input",
      label: "Last Name",
      placeholder: "Enter last name",
      required: true,
      events: [
        { key: "trim" },
        { key: "validateRequired", trigger: "submit" },
      ],
    },
    age: {
      type: "input",
      label: "Age",
      placeholder: "Enter age",
      required: true,
      events: [
        { key: "validateRequired", trigger: "submit" },
        { key: "validateRange", args: { min: 18, max: 100 }, trigger: "submit" },
      ],
    },
    country: {
      type: "select",
      label: "Country",
      placeholder: "Select country",
      required: true,
      options: [
        { label: "United States", value: "us" },
        { label: "United Kingdom", value: "uk" },
        { label: "Canada", value: "ca" },
      ],
      events: [{ key: "validateRequired", trigger: "submit" }],
    },
    city: {
      type: "select",
      label: "City",
      placeholder: "Select city",
      required: true,
      options: [
        { label: "New York", value: "New York" },
        { label: "Los Angeles", value: "Los Angeles" },
        { label: "Chicago", value: "Chicago" },
        { label: "London", value: "London" },
        { label: "Manchester", value: "Manchester" },
        { label: "Birmingham", value: "Birmingham" },
        { label: "Toronto", value: "Toronto" },
        { label: "Vancouver", value: "Vancouver" },
        { label: "Montreal", value: "Montreal" },
      ],
      events: [
        { key: "validateRequired", trigger: "submit" },
        { key: "validateCityCountry", trigger: "change" },
      ],
    },
    bio: {
      type: "textarea",
      label: "Bio",
      placeholder: "Tell us about yourself...",
      required: false,
      props: { rows: 4 },
    },
    newsletter: {
      type: "checkbox",
      label: "Subscribe to newsletter",
    },
  },
};

/**
 * User Profile Layout
 */
const profileFormLayout: LayoutSchema = {
  type: "column",
  elements: [
    { type: "row", elements: [{ type: "field", field: "username" }] },
    { type: "row", elements: [{ type: "field", field: "email" }] },
    {
      type: "row",
      elements: [
        { type: "field", field: "firstName" },
        { type: "field", field: "lastName" },
      ],
    },
    { type: "row", elements: [{ type: "field", field: "age" }] },
    { type: "row", elements: [{ type: "field", field: "country" }] },
    { type: "row", elements: [{ type: "field", field: "city" }] },
    { type: "row", elements: [{ type: "field", field: "bio" }] },
    { type: "row", elements: [{ type: "field", field: "newsletter" }] },
  ],
};

/**
 * Load Data Example Component
 */
export const LoadDataExample = () => {
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string[]>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [mode, setMode] = useState<"view" | "edit">("view");

  // Get the form engine API
  const api = useFormEngine(
    formData,
    formErrors,
    profileFormSchema,
    setFormData,
    setFormErrors
  );

  // Simulate loading data from API
  useEffect(() => {
    const loadUserData = async () => {
      setIsLoading(true);

      // Simulate API call delay
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Load data into form
      setFormData(mockUserData);
      setIsLoading(false);
    };

    loadUserData();
  }, []);

  const handleSave = async () => {
    await api.executeCommand("validateAll");

    setTimeout(() => {
      const hasErrors = Object.values(formErrors).some(
        (errors) => errors && errors.length > 0
      );

      if (!hasErrors) {
        console.log("Saving data:", formData);
        alert("Profile updated successfully!");
        setMode("view");
      } else {
        alert("Please fix validation errors before saving.");
        console.log("Errors:", formErrors);
      }
    }, 100);
  };

  const handleCancel = () => {
    setFormData(mockUserData);
    setFormErrors({});
    setMode("view");
  };

  const handleLoadNewData = () => {
    const newUserData = {
      id: "user-456",
      username: "jane_smith",
      email: "jane.smith@example.com",
      firstName: "Jane",
      lastName: "Smith",
      age: 32,
      country: "uk",
      city: "London",
      bio: "Product designer with a passion for creating intuitive interfaces.",
      newsletter: false,
      createdAt: "2023-06-20",
    };

    setFormData(newUserData);
    setFormErrors({});
    setMode("view");
  };

  if (isLoading) {
    return (
      <div style={{ padding: "40px", textAlign: "center" }}>
        <h2>Loading user data...</h2>
        <p>Please wait while we fetch your profile information.</p>
      </div>
    );
  }

  return (
    <div style={{ padding: "40px", maxWidth: "900px", margin: "0 auto" }}>
      <div
        style={{
          marginBottom: "20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>User Profile</h2>
          <p style={{ margin: "4px 0", color: "#6b7280" }}>
            Mode: <strong>{mode === "view" ? "View Only" : "Edit Mode"}</strong>
          </p>
        </div>
        {mode === "view" && (
          <button
            onClick={() => setMode("edit")}
            style={{
              padding: "10px 20px",
              backgroundColor: "#3b82f6",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "14px",
              fontWeight: "500",
            }}
          >
            Edit Profile
          </button>
        )}
      </div>

      <div
        style={{
          opacity: mode === "view" ? 0.7 : 1,
          pointerEvents: mode === "view" ? "none" : "auto",
        }}
      >
        <FormEngineRenderer
          data={formData}
          errors={formErrors}
          schema={profileFormSchema}
          layoutSchema={profileFormLayout}
          onChange={setFormData}
          onError={setFormErrors}
        />
      </div>

      {mode === "edit" && (
        <div
          style={{
            marginTop: "24px",
            display: "flex",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <button
            onClick={handleSave}
            style={{
              padding: "12px 24px",
              backgroundColor: "#10b981",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "14px",
              fontWeight: "500",
            }}
          >
            Save Changes
          </button>
          <button
            onClick={handleCancel}
            style={{
              padding: "12px 24px",
              backgroundColor: "#6b7280",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "14px",
              fontWeight: "500",
            }}
          >
            Cancel
          </button>
        </div>
      )}

      <div
        style={{
          marginTop: "24px",
          padding: "16px",
          backgroundColor: "#f3f4f6",
          borderRadius: "6px",
        }}
      >
        <h3 style={{ marginTop: 0 }}>Demo Actions</h3>
        <button
          onClick={handleLoadNewData}
          style={{
            padding: "10px 20px",
            backgroundColor: "#8b5cf6",
            color: "white",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: "500",
          }}
        >
          Load Different User Data
        </button>
      </div>

      {/* Debug view */}
      <div style={{ marginTop: "40px" }}>
        <h3>Form Data (Debug)</h3>
        <pre
          style={{
            backgroundColor: "#f3f4f6",
            padding: "16px",
            borderRadius: "6px",
            overflow: "auto",
            fontSize: "12px",
            color: "#1a1a1a",
          }}
        >
          {JSON.stringify(formData, null, 2)}
        </pre>

        {Object.keys(formErrors).length > 0 && (
          <>
            <h3 style={{ marginTop: "20px" }}>Form Errors (Debug)</h3>
            <pre
              style={{
                backgroundColor: "#fef2f2",
                padding: "16px",
                borderRadius: "6px",
                overflow: "auto",
                fontSize: "12px",
                color: "#1a1a1a",
              }}
            >
              {JSON.stringify(formErrors, null, 2)}
            </pre>
          </>
        )}
      </div>
    </div>
  );
}

export default LoadDataExample;
