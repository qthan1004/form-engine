import React from "react";
import type { FieldProps } from "../../types/components";
import { FieldErrors } from "./FieldErrors";

/**
 * Single checkbox field component.
 */
export const CheckboxField: React.FC<FieldProps> = ({
  schema,
  value,
  errors,
  onChange,
  onBlur,
}) => {
  return (
    <div className={`form-field form-checkbox ${schema.className || ""}`}>
      <label className="checkbox-label">
        <input
          type="checkbox"
          checked={!!value}
          disabled={schema.disabled}
          onChange={(e) => onChange(e.target.checked)}
          onBlur={onBlur}
        />
        <span className="checkbox-text">
          {schema.label}
          {schema.required && <span className="required-star">*</span>}
        </span>
      </label>
      <FieldErrors errors={errors} />
    </div>
  );
};
