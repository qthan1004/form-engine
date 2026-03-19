/**
 * Custom Component Example
 *
 * Demonstrates how to create and register custom field components,
 * custom events, and custom commands.
 */

import React, { useState } from "react";
import {
  initializeFormEngine,
  FormEngineRenderer,
  registerComponent,
  registerEvent,
  registerCommand,
  useFormEngine,
} from "../index";
import type { FieldProps, EventHandler, CommandHandler } from "../types";
import type { FormSchema, LayoutSchema } from "../../form-core";

// Initialize the form engine
initializeFormEngine();

/**
 * Custom Rating Component
 */
const RatingField: React.FC<FieldProps> = ({
  field,
  value,
  errors,
  onChange,
}) => {
  const rating = value || 0;

  return (
    <div className="form-field">
      {field.label && (
        <label className="form-label">
          {field.label}
          {field.required && <span className="required">*</span>}
        </label>
      )}
      <div style={{ display: "flex", gap: "8px" }}>
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            style={{
              fontSize: "24px",
              background: "none",
              border: "none",
              cursor: "pointer",
              color: star <= rating ? "#fbbf24" : "#d1d5db",
            }}
          >
            ★
          </button>
        ))}
      </div>
      {errors && errors.length > 0 && (
        <div className="form-errors">
          {errors.map((error, idx) => (
            <span key={idx} className="form-error">
              {error}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

/**
 * Custom Color Picker Component
 */
const ColorPickerField: React.FC<FieldProps> = ({
  field,
  value,
  errors,
  onChange,
}) => {
  const colors = [
    "#ef4444",
    "#f59e0b",
    "#10b981",
    "#3b82f6",
    "#8b5cf6",
    "#ec4899",
  ];

  return (
    <div className="form-field">
      {field.label && (
        <label className="form-label">
          {field.label}
          {field.required && <span className="required">*</span>}
        </label>
      )}
      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
        {colors.map((color) => (
          <button
            key={color}
            type="button"
            onClick={() => onChange(color)}
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "8px",
              backgroundColor: color,
              border: value === color ? "3px solid #000" : "2px solid #d1d5db",
              cursor: "pointer",
            }}
          />
        ))}
      </div>
      {value && (
        <div style={{ marginTop: "8px", fontSize: "14px", color: "#666" }}>
          Selected: {value}
        </div>
      )}
      {errors && errors.length > 0 && (
        <div className="form-errors">
          {errors.map((error, idx) => (
            <span key={idx} className="form-error">
              {error}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

// Register custom components
registerComponent("rating", RatingField);
registerComponent("colorPicker", ColorPickerField);

/**
 * Custom Event: Validate minimum rating
 */
const validateMinRating: EventHandler = (context, args) => {
  const minRating = args?.minRating || 1;

  if (context.value < minRating) {
    const errorMessage = `Minimum rating is ${minRating} stars`;
    const currentErrors = context.getError(context.path);

    if (!currentErrors.includes(errorMessage)) {
      context.setError(context.path, [...currentErrors, errorMessage]);
    }
  } else {
    const currentErrors = context.getError(context.path);
    const filteredErrors = currentErrors.filter(
      (e) => !e.startsWith("Minimum rating")
    );
    context.setError(context.path, filteredErrors);
  }

  return context.value;
};

// Register custom event
registerEvent("validateMinRating", validateMinRating);

/**
 * Custom Command: Auto-fill demo data
 */
const autoFillDemoCommand: CommandHandler = (context) => {
  context.setData({
    productName: "Amazing Product",
    rating: 5,
    favoriteColor: "#3b82f6",
    review: "This is an automatically filled demo review!",
  });
};

// Register custom command
registerCommand("autoFillDemo", autoFillDemoCommand);

/**
 * Custom form schema — field definitions
 */
const customFormSchema: FormSchema = {
  type: "object",
  metadata: {
    title: "Product Review",
    description: "Share your thoughts about our product",
  },
  properties: {
    productName: {
      type: "input",
      label: "Product Name",
      placeholder: "Enter product name",
      required: true,
      events: [{ key: "trim" }, { key: "validateRequired" }],
    },
    rating: {
      type: "rating",
      label: "Your Rating",
      required: true,
      events: [
        { key: "validateRequired" },
        { key: "validateMinRating", args: { minRating: 3 } },
      ],
    },
    favoriteColor: {
      type: "colorPicker",
      label: "Favorite Color",
      required: true,
      events: [{ key: "validateRequired" }],
    },
    review: {
      type: "textarea",
      label: "Your Review",
      placeholder: "Write your review here...",
      required: true,
      props: { rows: 5 },
      events: [
        { key: "validateRequired" },
        { key: "validateMinLength", args: { minLength: 20 } },
      ],
    },
  },
};

/**
 * Custom form layout
 */
const customFormLayout: LayoutSchema = {
  type: "column",
  elements: [
    { type: "row", elements: [{ type: "field", field: "productName" }] },
    { type: "row", elements: [{ type: "field", field: "rating" }] },
    { type: "row", elements: [{ type: "field", field: "favoriteColor" }] },
    { type: "row", elements: [{ type: "field", field: "review" }] },
  ],
};

/**
 * Example component using custom components
 */
export const CustomComponentExample = () => {
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string[]>>({});

  // Get the form engine API
  const api = useFormEngine(
    formData,
    formErrors,
    customFormSchema,
    setFormData,
    setFormErrors
  );

  const handleAutoFill = async () => {
    await api.executeCommand("autoFillDemo");
  };

  const handleSubmit = async () => {
    await api.executeCommand("validateAll");

    const hasErrors = Object.values(formErrors).some(
      (errors) => errors && errors.length > 0
    );

    if (!hasErrors) {
      alert("Form submitted! Check console for data.");
      console.log("Submitted:", formData);
    } else {
      alert("Please fix validation errors before submitting.");
    }
  };

  return (
    <div style={{ padding: "40px", maxWidth: "900px", margin: "0 auto" }}>
      <FormEngineRenderer
        data={formData}
        errors={formErrors}
        schema={customFormSchema}
        layoutSchema={customFormLayout}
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
          Submit Review
        </button>
        <button
          onClick={handleAutoFill}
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
          Auto-Fill Demo
        </button>
        <button
          onClick={() => api.executeCommand("resetForm")}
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
      </div>
    </div>
  );
}

export default CustomComponentExample;
