/**
 * Basic Form Engine Example
 *
 * Demonstrates basic usage of the form engine with a simple contact form.
 * Uses separate schema + layoutSchema architecture.
 */

import { useState } from "react";
import { initializeFormEngine, FormEngineRenderer } from "../index";
import type { FormSchema, LayoutSchema } from "../../form-core";

// Initialize the form engine (do this once at app startup)
initializeFormEngine();

/**
 * Contact form schema — field definitions
 */
const contactFormSchema: FormSchema = {
  type: "object",
  metadata: { title: "Contact Us", description: "Please fill out the form below and we will get back to you." },
  properties: {
    firstName: {
      type: "input",
      label: "First Name",
      placeholder: "Enter your first name",
      required: true,
      events: [{ key: "trim" }, { key: "validateRequired" }],
    },
    lastName: {
      type: "input",
      label: "Last Name",
      placeholder: "Enter your last name",
      required: true,
      events: [{ key: "trim" }, { key: "validateRequired" }],
    },
    email: {
      type: "email",
      label: "Email Address",
      placeholder: "your.email@example.com",
      required: true,
      events: [
        { key: "trim" },
        { key: "lowercase" },
        { key: "validateRequired" },
        { key: "validateEmail" },
      ],
    },
    subject: {
      type: "select",
      label: "Subject",
      placeholder: "Select a subject",
      required: true,
      options: [
        { label: "General Inquiry", value: "general" },
        { label: "Technical Support", value: "support" },
        { label: "Sales", value: "sales" },
        { label: "Feedback", value: "feedback" },
      ],
      events: [{ key: "validateRequired" }],
    },
    message: {
      type: "textarea",
      label: "Message",
      placeholder: "Enter your message here...",
      required: true,
      props: { rows: 6 },
      events: [
        { key: "validateRequired" },
        { key: "validateMinLength", args: { minLength: 10 } },
      ],
    },
    subscribe: {
      type: "checkbox",
      label: "Subscribe to our newsletter",
    },
  },
};

/**
 * Contact form layout
 */
const contactFormLayout: LayoutSchema = {
  type: "column",
  elements: [
    {
      type: "row",
      elements: [
        { type: "field", field: "firstName" },
        { type: "field", field: "lastName" },
      ],
    },
    { type: "row", elements: [{ type: "field", field: "email" }] },
    { type: "row", elements: [{ type: "field", field: "subject" }] },
    { type: "row", elements: [{ type: "field", field: "message" }] },
    { type: "row", elements: [{ type: "field", field: "subscribe" }] },
  ],
};

/**
 * Example component using the form engine
 */
export const BasicExample = () => {
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string[]>>({});

  const handleSubmit = async () => {
    console.log("Submitting form:", formData);
    alert("Form submitted! Check console for data.");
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
        schema={contactFormSchema}
        layoutSchema={contactFormLayout}
        onChange={setFormData}
        onError={setFormErrors}
      />

      <div style={{ marginTop: "24px", display: "flex", gap: "12px" }}>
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
          Clear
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
                backgroundColor: "#fee",
                padding: "16px",
                borderRadius: "6px",
                overflow: "auto",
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

export default BasicExample;
