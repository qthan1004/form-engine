/**
 * Advanced Form Engine Example
 *
 * Comprehensive demo showcasing:
 * - Custom field components (Slider, Tags, DatePicker, Password Strength)
 * - Custom validation rules
 * - Custom events and transformations
 * - Custom commands
 * - Complex field dependencies
 * - Conditional logic
 */

import { useState } from "react";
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
 * Custom Component: Slider Field
 */
const SliderField: React.FC<FieldProps> = ({
  field,
  value,
  errors,
  onChange,
}) => {
  const numValue = value || field.props?.min || 0;

  return (
    <div className="form-field">
      {field.label && (
        <label className="form-label">
          {field.label}
          {field.required && <span className="required">*</span>}
        </label>
      )}
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <input
          type="range"
          min={field.props?.min || 0}
          max={field.props?.max || 100}
          step={field.props?.step || 1}
          value={numValue}
          onChange={(e) => onChange(Number(e.target.value))}
          style={{ flex: 1 }}
        />
        <span
          style={{
            minWidth: "40px",
            textAlign: "center",
            fontWeight: "600",
            color: "#3b82f6",
          }}
        >
          {numValue}
        </span>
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
 * Custom Component: Tags Input
 */
const TagsField: React.FC<FieldProps> = ({
  field,
  value,
  errors,
  onChange,
}) => {
  const tags: string[] = value || [];
  const [inputValue, setInputValue] = useState("");

  const addTag = () => {
    if (inputValue.trim() && !tags.includes(inputValue.trim())) {
      onChange([...tags, inputValue.trim()]);
      setInputValue("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    onChange(tags.filter((tag) => tag !== tagToRemove));
  };

  return (
    <div className="form-field">
      {field.label && (
        <label className="form-label">
          {field.label}
          {field.required && <span className="required">*</span>}
        </label>
      )}
      <div style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
        <input
          type="text"
          className="form-input"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addTag();
            }
          }}
          placeholder={field.placeholder || "Type and press Enter"}
          style={{ flex: 1 }}
        />
        <button
          type="button"
          onClick={addTag}
          style={{
            padding: "8px 16px",
            backgroundColor: "#3b82f6",
            color: "white",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
          }}
        >
          Add
        </button>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
        {tags.map((tag, idx) => (
          <span
            key={idx}
            style={{
              backgroundColor: "#e0e7ff",
              color: "#3730a3",
              padding: "4px 8px",
              borderRadius: "4px",
              fontSize: "13px",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            {tag}
            <button
              type="button"
              onClick={() => removeTag(tag)}
              style={{
                background: "none",
                border: "none",
                color: "#3730a3",
                cursor: "pointer",
                padding: "0",
                fontSize: "16px",
                lineHeight: "1",
              }}
            >
              ×
            </button>
          </span>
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
 * Custom Component: Password Strength Indicator
 */
const PasswordStrengthField: React.FC<FieldProps> = ({
  field,
  value,
  errors,
  onChange,
  onBlur,
}) => {
  const password = value || "";

  const calculateStrength = (pwd: string): number => {
    let strength = 0;
    if (pwd.length >= 8) strength++;
    if (pwd.length >= 12) strength++;
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) strength++;
    if (/\d/.test(pwd)) strength++;
    if (/[^a-zA-Z0-9]/.test(pwd)) strength++;
    return strength;
  };

  const strength = calculateStrength(password);
  const strengthLabels = ["Very Weak", "Weak", "Fair", "Good", "Strong"];
  const strengthColors = [
    "#dc2626",
    "#f59e0b",
    "#fbbf24",
    "#10b981",
    "#059669",
  ];

  return (
    <div className="form-field">
      {field.label && (
        <label className="form-label">
          {field.label}
          {field.required && <span className="required">*</span>}
        </label>
      )}
      <input
        type="password"
        className={`form-input ${errors && errors.length > 0 ? "error" : ""}`}
        value={password}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        placeholder={field.placeholder}
      />
      {password && (
        <div style={{ marginTop: "8px" }}>
          <div
            style={{
              height: "4px",
              backgroundColor: "#e5e7eb",
              borderRadius: "2px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${(strength / 5) * 100}%`,
                backgroundColor: strengthColors[strength - 1] || "#dc2626",
                transition: "all 0.3s",
              }}
            />
          </div>
          <div
            style={{
              fontSize: "12px",
              marginTop: "4px",
              color: strengthColors[strength - 1] || "#dc2626",
            }}
          >
            Strength: {strengthLabels[strength - 1] || "Very Weak"}
          </div>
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
registerComponent("slider", SliderField);
registerComponent("tags", TagsField);
registerComponent("passwordStrength", PasswordStrengthField);

// ── Custom Validators ────────────────────────────────────────

const validatePasswordStrength: EventHandler = (context) => {
  const password = context.value || "";
  const currentErrors = context.getError(context.path);

  if (password.length < 8) {
    const errorMessage = "Password must be at least 8 characters";
    if (!currentErrors.includes(errorMessage)) {
      context.setError(context.path, [...currentErrors, errorMessage]);
    }
  } else {
    const filteredErrors = currentErrors.filter(
      (e) => e !== "Password must be at least 8 characters"
    );
    context.setError(context.path, filteredErrors);
  }

  if (!/[A-Z]/.test(password)) {
    const errorMessage = "Password must contain at least one uppercase letter";
    if (!currentErrors.includes(errorMessage)) {
      context.setError(context.path, [...currentErrors, errorMessage]);
    }
  } else {
    const filteredErrors = currentErrors.filter(
      (e) => e !== "Password must contain at least one uppercase letter"
    );
    context.setError(context.path, filteredErrors);
  }

  if (!/\d/.test(password)) {
    const errorMessage = "Password must contain at least one number";
    if (!currentErrors.includes(errorMessage)) {
      context.setError(context.path, [...currentErrors, errorMessage]);
    }
  } else {
    const filteredErrors = currentErrors.filter(
      (e) => e !== "Password must contain at least one number"
    );
    context.setError(context.path, filteredErrors);
  }

  return context.value;
};

const validateTagsCount: EventHandler = (context, args) => {
  const tags = context.value || [];
  const minTags = args?.minTags || 0;
  const maxTags = args?.maxTags || Infinity;

  const currentErrors = context.getError(context.path);

  if (tags.length < minTags) {
    const errorMessage = `Please add at least ${minTags} tag${minTags > 1 ? "s" : ""}`;
    if (!currentErrors.includes(errorMessage)) {
      context.setError(context.path, [...currentErrors, errorMessage]);
    }
  } else if (tags.length > maxTags) {
    const errorMessage = `Maximum ${maxTags} tag${maxTags > 1 ? "s" : ""} allowed`;
    if (!currentErrors.includes(errorMessage)) {
      context.setError(context.path, [...currentErrors, errorMessage]);
    }
  } else {
    const filteredErrors = currentErrors.filter((e) => !e.includes("tag"));
    context.setError(context.path, filteredErrors);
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
    const filteredErrors = currentErrors.filter((e) => e !== errorMessage);
    context.setError(context.path, filteredErrors);
  }

  return context.value;
};

const validateAlphanumeric: EventHandler = (context) => {
  const value = context.value || "";
  const currentErrors = context.getError(context.path);
  const errorMessage = "Only letters, numbers, and underscores are allowed";

  if (value && !/^[a-zA-Z0-9_]+$/.test(value)) {
    if (!currentErrors.includes(errorMessage)) {
      context.setError(context.path, [...currentErrors, errorMessage]);
    }
  } else {
    const filteredErrors = currentErrors.filter((e) => e !== errorMessage);
    context.setError(context.path, filteredErrors);
  }

  return context.value;
};

const validateNoSpaces: EventHandler = (context) => {
  const value = context.value || "";
  const currentErrors = context.getError(context.path);
  const errorMessage = "Spaces are not allowed";

  if (value && /\s/.test(value)) {
    if (!currentErrors.includes(errorMessage)) {
      context.setError(context.path, [...currentErrors, errorMessage]);
    }
  } else {
    const filteredErrors = currentErrors.filter((e) => e !== errorMessage);
    context.setError(context.path, filteredErrors);
  }

  return context.value;
};

const validatePasswordSpecialChar: EventHandler = (context) => {
  const password = context.value || "";
  const currentErrors = context.getError(context.path);
  const errorMessage =
    "Password must contain at least one special character (!@#$%^&*)";

  if (password && !/[!@#$%^&*]/.test(password)) {
    if (!currentErrors.includes(errorMessage)) {
      context.setError(context.path, [...currentErrors, errorMessage]);
    }
  } else {
    const filteredErrors = currentErrors.filter(
      (e) => !e.includes("special character")
    );
    context.setError(context.path, filteredErrors);
  }

  return context.value;
};

// Register custom events
registerEvent("validatePasswordStrength", validatePasswordStrength);
registerEvent("validateTagsCount", validateTagsCount);
registerEvent("validateConfirmPassword", validateConfirmPassword);
registerEvent("validateAlphanumeric", validateAlphanumeric);
registerEvent("validateNoSpaces", validateNoSpaces);
registerEvent("validatePasswordSpecialChar", validatePasswordSpecialChar);

/**
 * Custom Command: Generate Random Password
 */
const generatePasswordCommand: CommandHandler = (context) => {
  const chars =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
  let password = "";
  for (let i = 0; i < 12; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  context.setData({
    ...context.data,
    password: password,
    confirmPassword: password,
  });

  context.setError("password", []);
  context.setError("confirmPassword", []);
};

registerCommand("generatePassword", generatePasswordCommand);

// ── Schema ─────────────────────────────────────────────────

const advancedFormSchema: FormSchema = {
  type: "object",
  metadata: {
    title: "Advanced User Registration",
    description: "Comprehensive form showcasing custom components and validations",
  },
  properties: {
    username: {
      type: "input",
      label: "Username",
      placeholder: "Choose a unique username",
      required: true,
      events: [
        { key: "trim" },
        { key: "lowercase" },
        { key: "validateAlphanumeric", trigger: "change" },
        { key: "validateNoSpaces", trigger: "change" },
        { key: "validateRequired", trigger: "submit" },
        { key: "validateMinLength", args: { minLength: 3 }, trigger: "submit" },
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
        { key: "validateRequired" },
        { key: "validateEmail" },
      ],
    },
    password: {
      type: "passwordStrength",
      label: "Password",
      placeholder: "Create a strong password",
      required: true,
      events: [
        { key: "validateRequired" },
        { key: "validatePasswordStrength" },
        { key: "validatePasswordSpecialChar" },
      ],
    },
    confirmPassword: {
      type: "input",
      label: "Confirm Password",
      placeholder: "Re-enter your password",
      required: true,
      events: [
        { key: "validateRequired" },
        { key: "validateConfirmPassword" },
      ],
    },
    age: {
      type: "slider",
      label: "Age",
      required: true,
      props: { min: 13, max: 100, step: 1 },
      events: [
        { key: "validateRequired" },
        { key: "validateRange", args: { min: 13, max: 100 } },
      ],
    },
    interests: {
      type: "tags",
      label: "Interests",
      placeholder: "Add your interests (e.g., coding, music, sports)",
      required: true,
      events: [
        { key: "validateRequired" },
        { key: "validateTagsCount", args: { minTags: 2, maxTags: 5 } },
      ],
    },
    country: {
      type: "select",
      label: "Country",
      placeholder: "Select your country",
      required: true,
      options: [
        { label: "United States", value: "us" },
        { label: "United Kingdom", value: "uk" },
        { label: "Canada", value: "ca" },
        { label: "Australia", value: "au" },
        { label: "Germany", value: "de" },
        { label: "France", value: "fr" },
        { label: "Japan", value: "jp" },
        { label: "Thailand", value: "th" },
      ],
      events: [{ key: "validateRequired" }],
    },
    agreeToTerms: {
      type: "checkbox",
      label: "I agree to the Terms and Conditions",
      required: true,
      events: [{ key: "validateRequired" }],
    },
    newsletter: {
      type: "checkbox",
      label: "Subscribe to our newsletter",
    },
  },
};

// ── Layout ─────────────────────────────────────────────────

const advancedFormLayout: LayoutSchema = {
  type: "column",
  elements: [
    { type: "row", elements: [{ type: "field", field: "username" }] },
    { type: "row", elements: [{ type: "field", field: "email" }] },
    { type: "row", elements: [{ type: "field", field: "password" }] },
    { type: "row", elements: [{ type: "field", field: "confirmPassword" }] },
    { type: "row", elements: [{ type: "field", field: "age" }] },
    { type: "row", elements: [{ type: "field", field: "interests" }] },
    { type: "row", elements: [{ type: "field", field: "country" }] },
    { type: "row", elements: [{ type: "field", field: "agreeToTerms" }] },
    { type: "row", elements: [{ type: "field", field: "newsletter" }] },
  ],
};

/**
 * Advanced Example Component
 */
export const AdvancedExample = () => {
  const [formData, setFormData] = useState<Record<string, any>>({
    age: 25,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string[]>>({});

  const api = useFormEngine(
    formData,
    formErrors,
    advancedFormSchema,
    setFormData,
    setFormErrors
  );

  const handleGeneratePassword = async () => {
    await api.executeCommand("generatePassword");
  };

  const handleSubmit = async () => {
    await api.executeCommand("validateAll");

    setTimeout(() => {
      const hasErrors = Object.values(formErrors).some(
        (errors) => errors && errors.length > 0
      );

      if (!hasErrors) {
        alert("Registration successful! Check console for data.");
        console.log("Submitted:", formData);
      } else {
        alert("Please fix validation errors before submitting.");
      }
    }, 100);
  };

  const handleClear = () => {
    setFormData({ age: 25 });
    setFormErrors({});
  };

  return (
    <div style={{ padding: "40px", maxWidth: "900px", margin: "0 auto" }}>
      <FormEngineRenderer
        data={formData}
        errors={formErrors}
        schema={advancedFormSchema}
        layoutSchema={advancedFormLayout}
        onChange={setFormData}
        onError={setFormErrors}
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
          Register
        </button>
        <button
          onClick={handleGeneratePassword}
          style={{
            padding: "12px 24px",
            backgroundColor: "#8b5cf6",
            color: "white",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: "500",
          }}
        >
          Generate Password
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
}

export default AdvancedExample;
