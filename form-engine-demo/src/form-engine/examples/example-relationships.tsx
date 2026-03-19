/**
 * Field Relationship Demo
 *
 * Demonstrates complex field relationships using the field-dependencies plugin:
 * - Dependent dropdowns (country → city) via declarative schema
 * - Cross-field validation (password confirmation, age match, date range)
 * - disableWhenEmpty, clearOnChange, emptyPlaceholder
 *
 * The hard-coded useEffect/useMemo dependency logic has been replaced
 * with a declarative `dependencies` config in the schema.
 */

import { useState, useMemo } from "react";
import {
  initializeFormEngine,
  FormEngineRenderer,
  registerEvent,
  useFormEngine,
} from "../index";
import type { EventHandler } from "../types";
import type { FormSchema, LayoutSchema } from "../../form-core";
import { createFieldDependencies } from "../../form-plugins/field-dependencies";

// Initialize the form engine
initializeFormEngine();

// ── Custom Validators ──────────────────────────────────────

const validateDateRange: EventHandler = (context) => {
  const endDate = context.value;
  const startDate = context.getValue("startDate");
  const currentErrors = context.getError(context.path);
  const errorMessage = "End date must be after start date";

  if (endDate && startDate && new Date(endDate) <= new Date(startDate)) {
    if (!currentErrors.includes(errorMessage)) {
      context.setError(context.path, [...currentErrors, errorMessage]);
    }
  } else {
    context.setError(
      context.path,
      currentErrors.filter((e) => e !== errorMessage),
    );
  }
  return context.value;
};

const validateAgeMatch: EventHandler = (context) => {
  const confirmAge = context.value;
  const age = context.getValue("age");
  const currentErrors = context.getError(context.path);
  const errorMessage = "Age confirmation does not match";

  if (confirmAge && age && Number(confirmAge) !== Number(age)) {
    if (!currentErrors.includes(errorMessage)) {
      context.setError(context.path, [...currentErrors, errorMessage]);
    }
  } else {
    context.setError(
      context.path,
      currentErrors.filter((e) => e !== errorMessage),
    );
  }
  return context.value;
};

const validateCityCountry: EventHandler = (context) => {
  const city = context.value;
  const country = context.getValue("country");
  const cityCountryMap: Record<string, string[]> = {
    us: ["New York", "Los Angeles", "Chicago"],
    uk: ["London", "Manchester", "Birmingham"],
    ca: ["Toronto", "Vancouver", "Montreal"],
  };
  const currentErrors = context.getError(context.path);
  const errorMessage = "Selected city does not match the country";

  if (
    city && country && cityCountryMap[country] &&
    !cityCountryMap[country].includes(city)
  ) {
    if (!currentErrors.includes(errorMessage)) {
      context.setError(context.path, [...currentErrors, errorMessage]);
    }
  } else {
    context.setError(
      context.path,
      currentErrors.filter((e) => e !== errorMessage),
    );
  }
  return context.value;
};

const validateConfirmPassword: EventHandler = (context) => {
  const confirmPassword = context.value;
  const password = context.getValue("password");
  const currentErrors = context.getError(context.path);
  const errorMessage = "Passwords do not match";

  if (confirmPassword && password !== confirmPassword) {
    if (!currentErrors.includes(errorMessage)) {
      context.setError(context.path, [...currentErrors, errorMessage]);
    }
  } else {
    context.setError(
      context.path,
      currentErrors.filter((e) => e !== errorMessage),
    );
  }
  return context.value;
};

// Register custom events
registerEvent("validateDateRange", validateDateRange);
registerEvent("validateAgeMatch", validateAgeMatch);
registerEvent("validateCityCountry", validateCityCountry);
registerEvent("validateConfirmPassword", validateConfirmPassword);

// ── Schema ─────────────────────────────────────────────────

const relationshipSchema: FormSchema = {
  type: "object",
  metadata: {
    title: "Field Relationship Demo",
    description: "Testing complex field relationships and dependencies",
  },
  properties: {
    password: {
      type: "input",
      label: "Password",
      placeholder: "Enter password",
      required: true,
      events: [
        { key: "validateRequired", trigger: "submit" },
        { key: "validateMinLength", args: { minLength: 6 }, trigger: "submit" },
      ],
    },
    confirmPassword: {
      type: "input",
      label: "Confirm Password",
      placeholder: "Re-enter password",
      required: true,
      events: [
        { key: "validateRequired", trigger: "submit" },
        { key: "validateConfirmPassword", trigger: "change" },
      ],
    },
    age: {
      type: "input",
      label: "Age",
      placeholder: "Enter your age",
      required: true,
      events: [
        { key: "validateRequired", trigger: "submit" },
        { key: "validateRange", args: { min: 18, max: 100 }, trigger: "submit" },
      ],
    },
    confirmAge: {
      type: "input",
      label: "Confirm Age",
      placeholder: "Re-enter your age",
      required: true,
      events: [
        { key: "validateRequired", trigger: "submit" },
        { key: "validateAgeMatch", trigger: "change" },
      ],
    },
    startDate: {
      type: "input",
      label: "Start Date",
      placeholder: "YYYY-MM-DD",
      required: true,
      props: { type: "date" },
      events: [{ key: "validateRequired", trigger: "submit" }],
    },
    endDate: {
      type: "input",
      label: "End Date",
      placeholder: "YYYY-MM-DD",
      required: true,
      props: { type: "date" },
      events: [
        { key: "validateRequired", trigger: "submit" },
        { key: "validateDateRange", trigger: "change" },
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
      // ── Declarative dependency: country → city ──
      dependencies: {
        watch: "country",
        filterOptions: {
          mapping: {
            us: ["New York", "Los Angeles", "Chicago"],
            uk: ["London", "Manchester", "Birmingham"],
            ca: ["Toronto", "Vancouver", "Montreal"],
          },
        },
        clearOnChange: true,
        disableWhenEmpty: true,
        emptyPlaceholder: "Please select a country first",
      },
    },
    phone: {
      type: "input",
      label: "Phone Number (Optional)",
      placeholder: "Enter phone number",
      required: false,
      events: [
        { key: "validateMinLength", args: { minLength: 10 }, trigger: "change" },
      ],
    },
    notes: {
      type: "textarea",
      label: "Additional Notes (Optional)",
      placeholder: "Any additional information...",
      required: false,
      props: { rows: 3 },
    },
    subscribeNewsletter: {
      type: "checkbox",
      label: "Subscribe to newsletter",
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
  },
};

// ── Layout ─────────────────────────────────────────────────

const relationshipLayout: LayoutSchema = {
  type: "column",
  elements: [
    { type: "row", elements: [{ type: "field", field: "password" }] },
    { type: "row", elements: [{ type: "field", field: "confirmPassword" }] },
    {
      type: "row",
      elements: [
        { type: "field", field: "age" },
        { type: "field", field: "confirmAge" },
      ],
    },
    {
      type: "row",
      elements: [
        { type: "field", field: "startDate" },
        { type: "field", field: "endDate" },
      ],
    },
    { type: "row", elements: [{ type: "field", field: "country" }] },
    { type: "row", elements: [{ type: "field", field: "city" }] },
    { type: "row", elements: [{ type: "field", field: "phone" }] },
    { type: "row", elements: [{ type: "field", field: "notes" }] },
    { type: "row", elements: [{ type: "field", field: "subscribeNewsletter" }] },
    { type: "row", elements: [{ type: "field", field: "email" }] },
  ],
};

// ── Component ──────────────────────────────────────────────

export const RelationshipExample = () => {
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string[]>>({});

  const api = useFormEngine(
    formData,
    formErrors,
    relationshipSchema,
    setFormData,
    setFormErrors,
  );

  // Create plugin instance (once, since schema is static)
  const fieldDeps = useMemo(
    () => createFieldDependencies(relationshipSchema),
    [],
  );

  const handleSubmit = async () => {
    await api.executeCommand("validateAll");
    setTimeout(() => {
      const hasErrors = Object.values(formErrors).some(
        (errors) => errors && errors.length > 0,
      );
      if (!hasErrors) {
        alert("Form submitted successfully! Check console for data.");
        console.log("Submitted:", formData);
      } else {
        alert("Please fix validation errors before submitting.");
        console.log("Errors:", formErrors);
      }
    }, 100);
  };

  const handleClear = () => {
    setFormData({});
    setFormErrors({});
  };

  return (
    <div style={{ padding: "40px", maxWidth: "900px", margin: "0 auto" }}>
      <FormEngineRenderer
        data={formData}
        errors={formErrors}
        schema={relationshipSchema}
        layoutSchema={relationshipLayout}
        onChange={setFormData}
        onError={setFormErrors}
        fieldDependencies={fieldDeps}
      />

      <div
        style={{
          marginTop: "24px",
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
        }}
      >
        <button
          onClick={handleSubmit}
          style={{
            padding: "12px 24px",
            backgroundColor: "#3b82f6",
            color: "white",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: "500",
          }}
        >
          Submit
        </button>
        <button
          onClick={handleClear}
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
          Clear Form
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
};

export default RelationshipExample;
