import React from "react";
import type { FieldProps } from "../../types/components";
import { FieldErrors } from "./FieldErrors";

/**
 * Dropdown select field component.
 */
export const SelectField: React.FC<FieldProps> = ({
  schema,
  value,
  errors,
  onChange,
  onBlur,
}) => {
  const options = schema.options || [];

  return (
    <div className={`form-field form-select ${schema.className || ""}`}>
      {schema.label && (
        <label htmlFor={schema.path} className="form-label">
          {schema.label}
          {schema.required && <span className="required-star">*</span>}
        </label>
      )}
      <select
        id={schema.path}
        value={value || ""}
        disabled={schema.disabled}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        className={errors.length > 0 ? "input-error" : ""}
      >
        <option value="" disabled>
          {schema.placeholder || "Select an option..."}
        </option>
        {options.map(
          (
            option: { label: string; value: string | number },
            index: number,
          ) => (
            <option key={index} value={option.value}>
              {option.label}
            </option>
          ),
        )}
      </select>
      <FieldErrors errors={errors} />
    </div>
  );
};
