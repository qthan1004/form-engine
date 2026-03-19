/**
 * Standard text/password input field component.
 */

import React from "react";
import type { FieldProps } from "../../types/components";
import { FieldErrors } from "./FieldErrors";

export const InputField: React.FC<FieldProps> = ({
  schema,
  value,
  errors,
  onChange,
  onBlur,
}) => {
  return (
    <div className={`form-field form-input ${schema.className || ""}`}>
      {schema.label && (
        <label htmlFor={schema.path} className="form-label">
          {schema.label}
          {schema.required && <span className="required-star">*</span>}
        </label>
      )}
      <input
        id={schema.path}
        type={schema.type || "text"}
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
