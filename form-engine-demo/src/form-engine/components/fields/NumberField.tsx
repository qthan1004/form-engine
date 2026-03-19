import React from "react";
import type { FieldProps } from "../../types/components";
import { FieldErrors } from "./FieldErrors";

/**
 * Numeric input field component.
 */
export const NumberField: React.FC<FieldProps> = ({
  schema,
  value,
  errors,
  onChange,
  onBlur,
}) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val === "") {
      onChange(null);
    } else {
      onChange(Number(val));
    }
  };

  return (
    <div className={`form-field form-number ${schema.className || ""}`}>
      {schema.label && (
        <label htmlFor={schema.path} className="form-label">
          {schema.label}
          {schema.required && <span className="required-star">*</span>}
        </label>
      )}
      <input
        id={schema.path}
        type="number"
        value={value ?? ""}
        placeholder={schema.placeholder}
        disabled={schema.disabled}
        readOnly={schema.readOnly}
        min={schema.props?.min}
        max={schema.props?.max}
        step={schema.props?.step}
        onChange={handleChange}
        onBlur={onBlur}
        className={errors.length > 0 ? "input-error" : ""}
      />
      <FieldErrors errors={errors} />
    </div>
  );
};
