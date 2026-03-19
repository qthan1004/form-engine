import React from "react";
import type { FieldProps } from "../../types/components";
import { FieldErrors } from "./FieldErrors";

/**
 * Email address input field component.
 */
export const EmailField: React.FC<FieldProps> = ({
  schema,
  value,
  errors,
  onChange,
  onBlur,
}) => {
  return (
    <div className={`form-field form-email ${schema.className || ""}`}>
      {schema.label && (
        <label htmlFor={schema.path} className="form-label">
          {schema.label}
          {schema.required && <span className="required-star">*</span>}
        </label>
      )}
      <input
        id={schema.path}
        type="email"
        value={value || ""}
        placeholder={schema.placeholder}
        disabled={schema.disabled}
        readOnly={schema.readOnly}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        className={errors.length > 0 ? "input-error" : ""}
      />
      <FieldErrors errors={errors} />
    </div>
  );
};
