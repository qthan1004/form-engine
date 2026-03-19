import React from "react";
import type { FieldProps } from "../../types/components";
import { FieldErrors } from "./FieldErrors";

/**
 * Multi-line textarea field component.
 */
export const TextareaField: React.FC<FieldProps> = ({
  schema,
  value,
  errors,
  onChange,
  onBlur,
}) => {
  return (
    <div className={`form-field form-textarea ${schema.className || ""}`}>
      {schema.label && (
        <label htmlFor={schema.path} className="form-label">
          {schema.label}
          {schema.required && <span className="required-star">*</span>}
        </label>
      )}
      <textarea
        id={schema.path}
        value={value || ""}
        placeholder={schema.placeholder}
        disabled={schema.disabled}
        readOnly={schema.readOnly}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        rows={schema.props?.rows || 4}
        className={errors.length > 0 ? "input-error" : ""}
      />
      <FieldErrors errors={errors} />
    </div>
  );
};
